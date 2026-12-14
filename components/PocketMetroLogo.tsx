import React from "react";
import { Image } from "react-native";

const darkInk = require("../assets/images/logo-light.png");
const lightInk = require("../assets/images/logo-dark.png");

export function PocketMetroLogo({ size, light = false }: { size: number; light?: boolean }) {
  return <Image accessible={false} source={light ? lightInk : darkInk} style={{ width: size, height: size }}
    resizeMode="contain" />;
}
