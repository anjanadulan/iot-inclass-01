#include <Arduino.h>
#include <WiFi.h>
#include <Firebase_ESP_Client.h>
#include <esp_timer.h>
#include <freertos/FreeRTOS.h>
#include <freertos/queue.h>
#include <freertos/task.h>
#include <sys/time.h>

#include "doorway_detector.h"
#include "firebase_ca.h"
#if __has_include("secrets.h")
#include "secrets.h"
#else
#include "secrets.example.h"
#endif

constexpr uint8_t outdoorPirPin = 4;
constexpr uint8_t indoorPirPin = 5;
constexpr int64_t warmupUs = 30'000'000;
constexpr uint32_t retryMs = 3000;
constexpr char crossingPath[] = "/entry/lastCrossing";

struct Crossing {
  Direction direction;
  int64_t capturedUs;
};

DoorwayDetector doorway;
QueueHandle_t latestCrossing = nullptr;

int64_t eventTimeMs(int64_t capturedUs) {
  timeval now{};
  if (gettimeofday(&now, nullptr) != 0 || now.tv_sec < 1700000000) return 0;

  const int64_t epochMs = static_cast<int64_t>(now.tv_sec) * 1000 + now.tv_usec / 1000;
  return epochMs - (esp_timer_get_time() - capturedUs) / 1000;
}

void firebaseTask(void *) {
  WiFi.mode(WIFI_STA);
  WiFi.setAutoReconnect(true);
  WiFi.begin(wifiSsid, wifiPassword);
  configTime(0, 0, "time.google.com", "pool.ntp.org");

  FirebaseConfig config;
  FirebaseAuth auth;
  FirebaseData database;
  config.api_key = firebaseApiKey;
  config.database_url = firebaseDatabaseUrl;
  config.cert.data = firebaseCaPem;
  config.token_status_callback = [](TokenInfo info) {
    if (info.status == token_status_error) {
      Serial.printf("Firebase authentication error: %d\n", info.error.code);
    }
  };
  auth.user.email = firebaseDeviceEmail;
  auth.user.password = firebaseDevicePassword;
  Firebase.begin(&config, &auth);

  Crossing pending{};
  uint32_t attemptedAt = millis() - retryMs;
  while (true) {
    xQueueReceive(latestCrossing, &pending, 0);

    const bool ready = WiFi.status() == WL_CONNECTED && Firebase.ready();
    const uint32_t now = millis();
    if (ready && pending.direction != Direction::none && now - attemptedAt >= retryMs) {
      const int64_t timestamp = eventTimeMs(pending.capturedUs);
      if (timestamp > 0) {
        attemptedAt = now;
        FirebaseJson payload;
        payload.set("direction", pending.direction == Direction::in ? "in" : "out");
        payload.set("updatedAt", timestamp);
        if (Firebase.RTDB.setJSON(&database, crossingPath, &payload)) {
          Serial.println("Crossing saved to Firebase.");
          pending.direction = Direction::none;
        } else {
          Serial.printf("Firebase write failed: %s\n", database.errorReason().c_str());
        }
      }
    }
    vTaskDelay(pdMS_TO_TICKS(100));
  }
}

void setup() {
  Serial.begin(115200);
  pinMode(outdoorPirPin, INPUT);
  pinMode(indoorPirPin, INPUT);
  Serial.println("PIRs warming up for 30 seconds.");

  if (!wifiSsid[0] || !firebaseApiKey[0] || !firebaseDatabaseUrl[0] ||
      !firebaseDeviceEmail[0] || !firebaseDevicePassword[0]) {
    Serial.println("Fill secrets.h to enable Firebase. Crossing detection runs on Serial.");
    return;
  }

  // The database stores the latest crossing, so one pending slot is enough.
  latestCrossing = xQueueCreate(1, sizeof(Crossing));
  if (!latestCrossing) {
    Serial.println("Could not allocate the Firebase queue. Using Serial only.");
    return;
  }
  if (xTaskCreate(firebaseTask, "firebase", 12288, nullptr, 1, nullptr) != pdPASS) {
    vQueueDelete(latestCrossing);
    latestCrossing = nullptr;
    Serial.println("Could not start Firebase. Using Serial only.");
  }
}

void loop() {
  const uint32_t now = millis();
  if (esp_timer_get_time() >= warmupUs) {
    const Direction direction = doorway.update(
      digitalRead(outdoorPirPin) == HIGH,
      digitalRead(indoorPirPin) == HIGH,
      now);

    if (direction != Direction::none) {
      if (latestCrossing) {
        const Crossing crossing{direction, esp_timer_get_time()};
        xQueueOverwrite(latestCrossing, &crossing);
      }
      Serial.println(direction == Direction::in ? "Person entered" : "Person exited");
    }
  }
  delay(10);
}
