#include <WiFi.h>
#include <DHT.h>
#include <ld2410.h>
#include <Firebase_ESP_Client.h>
#include <addons/TokenHelper.h>
#include <addons/RTDBHelper.h>

#define WIFI_SSID "1234"
#define WIFI_PASSWORD "mel1devaraj"

#define apiKey "AIzaSyBJ7mcQzn1HQ3SkS0rYnQ0HaNt-sp7H-48"
#define databaseURL "https://iotact1-facde-default-rtdb.asia-southeast1.firebasedatabase.app/"
#define USER_EMAIL "dnmasteryt@gmail.com"
#define USER_PASSWORD "123456789"

#define ROOM "living-room"

#define PIR_OUT 4
#define PIR_IN  5
#define DHT_PIN 6
#define BUZZER  8
#define HALL_DOOR   15
#define HALL_WINDOW 16
#define LD_RX 17
#define LD_TX 18

DHT dht(DHT_PIN, DHT22);
ld2410 radar;

HardwareSerial radarSerial(1);

FirebaseData fbdo;
FirebaseAuth auth;
FirebaseConfig config;

bool armed = false;
bool doorOpen = false;
bool windowOpen = false;
unsigned long tOut = 0;
unsigned long tIn = 0;
unsigned long lastRoom = 0;
unsigned long lastArmed = 0;
unsigned long lastPresence = 0;
bool occupied = false;

void setEvent(const char* label) {
  FirebaseJson j;
  j.set("lastEvent", label);
  j.set("lastEventAt/.sv", "timestamp");
  Firebase.RTDB.updateNode(&fbdo, "/motion", &j);
}

void setup() {
  Serial.begin(115200);
  pinMode(PIR_OUT, INPUT);
  pinMode(PIR_IN, INPUT);
  pinMode(BUZZER, OUTPUT);
  pinMode(HALL_DOOR, INPUT_PULLUP);
  pinMode(HALL_WINDOW, INPUT_PULLUP);

  dht.begin();
  radarSerial.begin(256000, SERIAL_8N1, LD_RX, LD_TX);
  radar.begin(radarSerial);

  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  while (WiFi.status() != WL_CONNECTED) delay(300);

  config.api_key = apiKey;
  config.database_url = databaseURL;
  auth.user.email = USER_EMAIL;
  auth.user.password = USER_PASSWORD;
  config.token_status_callback = tokenStatusCallback;
  Firebase.reconnectWiFi(true);
  Firebase.begin(&config, &auth);
}

void loop() {
  unsigned long now = millis();
  radar.read();

  
  if (digitalRead(PIR_OUT) && !tOut) tOut = now;
  if (digitalRead(PIR_IN)  && !tIn)  tIn  = now;

  if (tOut && tIn) {
    long gap = (long)tIn - (long)tOut;
    if (labs(gap) < 200)      setEvent("No crossing recorded");
    else if (gap > 0)         setEvent("Person entered");
    else                      setEvent("Person exited");
    tOut = tIn = 0;
    delay(2000);
    
  } else if ((tOut && now - tOut > 3000) || (tIn && now - tIn > 3000)) {
    setEvent("No crossing recorded");
    tOut = tIn = 0;
  }

  
  bool d = digitalRead(HALL_DOOR) == HIGH;
  bool w = digitalRead(HALL_WINDOW) == HIGH;
  if (d != doorOpen || w != windowOpen) {
    doorOpen = d; windowOpen = w;
    FirebaseJson j;
    j.set("door/open", d);
    j.set("window/open", w);
    Firebase.RTDB.updateNode(&fbdo, "/security", &j);
  }

  digitalWrite(BUZZER, (armed && (doorOpen || windowOpen)) ? HIGH : LOW);

  
  if (radar.presenceDetected()) { occupied = true; lastPresence = now; }
  else if (now - lastPresence > 3000) occupied = false;

  
  if (now - lastRoom > 3000) {
    lastRoom = now;
    FirebaseJson j;
    j.set("temperature", dht.readTemperature());
    j.set("humidity", dht.readHumidity());
    j.set("occupied", occupied);
    j.set("updatedAt/.sv", "timestamp");
    Firebase.RTDB.updateNode(&fbdo, "/rooms/" ROOM, &j);
  }

  
  if (now - lastArmed > 2000) {
    lastArmed = now;
    if (Firebase.RTDB.getBool(&fbdo, "/security/armed")) armed = fbdo.boolData();
  }
}