import React from "react";
import { NavigationContext } from "@react-navigation/native";
import { LinearTransition, ReduceMotion, useReducedMotion } from "react-native-reanimated";

export const motionLayout = LinearTransition.duration(260).reduceMotion(
  ReduceMotion.System,
);
// Paper sheets render above NavigationContainer, so navigation focus is optional.
export function useMotionFocus() {
  const navigation = React.useContext(NavigationContext);
  const subscribe = React.useCallback(
    (changed: () => void) => {
      if (!navigation) return () => {};
      const focus = navigation.addListener("focus", changed);
      const blur = navigation.addListener("blur", changed);
      return () => {
        focus();
        blur();
      };
    },
    [navigation],
  );
  return React.useSyncExternalStore(
    subscribe,
    () => navigation?.isFocused() ?? true,
    () => true,
  );
}
export function useMotionEnabled() {
  return !useReducedMotion();
}
