#pragma once

#include <stdint.h>

enum class Direction { none, in, out };

class DoorwayDetector {
public:
  constexpr Direction update(bool outdoor, bool indoor, uint32_t now) {
    if (state == State::waitingForClear) {
      if (!outdoor && !indoor) state = State::ready;
      return Direction::none;
    }

    if (state == State::ready) {
      if (outdoor && indoor) {
        state = State::waitingForClear;
      } else if (outdoor || indoor) {
        state = outdoor ? State::outdoorFirst : State::indoorFirst;
        firstAt = now;
      }
      return Direction::none;
    }

    const uint32_t elapsed = now - firstAt;
    if (elapsed > crossingWindowMs) {
      state = State::waitingForClear;
      return Direction::none;
    }

    const bool entering = state == State::outdoorFirst;
    if (!(entering ? indoor : outdoor)) return Direction::none;

    state = State::waitingForClear;
    if (elapsed < minimumSeparationMs) return Direction::none;
    return entering ? Direction::in : Direction::out;
  }

private:
  enum class State { waitingForClear, ready, outdoorFirst, indoorFirst };
  static constexpr uint32_t crossingWindowMs = 2000;
  static constexpr uint32_t minimumSeparationMs = 120;
  State state = State::waitingForClear;
  uint32_t firstAt = 0;
};
