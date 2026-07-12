import { StatusBar } from "react-native";

import { AppShell } from "@/components/app-shell";

export default function App() {
  return (
    <>
      <StatusBar hidden />
      <AppShell />
    </>
  );
}
