// src/navigation/RootNavigator.jsx
import React from "react";
import { ActivityIndicator, View } from "react-native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { useAuth } from "../context/AuthContext";
import { TerminologyProvider } from "../context/TerminologyContext";

import LoginScreen           from "../screens/auth/LoginScreen";
import RegisterScreen        from "../screens/auth/RegisterScreen";
import ForgotPasswordScreen  from "../screens/auth/ForgotPasswordScreen";
import ConnectionErrorScreen from "../screens/auth/ConnectionErrorScreen";

import AppTabs               from "./AppTabs";
import ChurchOnboardingStack from "./stacks/ChurchOnboardingStack";

const Stack = createNativeStackNavigator();

const BG = "#F5F6FA";
const BRAND_BLUE = "#4158D0";

function Loading() {
  return (
    <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: BG }}>
      <ActivityIndicator size="large" color={BRAND_BLUE} />
    </View>
  );
}

export default function RootNavigator() {
  const { initializing, user, churchStatus } = useAuth();

  if (initializing || (user && churchStatus === "checking")) return <Loading />;

  // ⚠️ Logado, mas /users/me falhou (rede, servidor acordando…)
  if (user && churchStatus === "error") {
    return (
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen name="ConnectionError" component={ConnectionErrorScreen} />
      </Stack.Navigator>
    );
  }

  // 🔒 Logado, mas sem igreja ativa (sem vínculo, pendente ou bloqueado).
  // A key remonta o portão quando o status muda, abrindo a tela certa.
  if (user && churchStatus !== "ready") {
    return (
      <Stack.Navigator key={`gate-${churchStatus}`} screenOptions={{ headerShown: false }}>
        <Stack.Screen name="ChurchGate" component={ChurchOnboardingStack} />
      </Stack.Navigator>
    );
  }

  // ✅ Logado e liberado — TerminologyProvider carrega os termos da igreja ativa
  return user ? (
    <TerminologyProvider>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen name="App" component={AppTabs} />
      </Stack.Navigator>
    </TerminologyProvider>
  ) : (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Login"          component={LoginScreen}          />
      <Stack.Screen name="Register"       component={RegisterScreen}       />
      <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
    </Stack.Navigator>
  );
}
