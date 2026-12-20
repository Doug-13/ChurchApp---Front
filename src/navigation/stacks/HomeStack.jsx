// src/navigation/stacks/HomeStack.jsx

import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";

import HomeScreen from "../../screens/home/HomeScreen";
import DirectoryScreen from "../../screens/home/DirectoryScreen";
import MemberPublicProfileScreen from "../../screens/home/MemberPublicProfileScreen";
import ChurchProfile from "../../screens/church/ChurchProfile";
import GivingScreen from "../../screens/giving/GivingScreen";
import GivingSettingsScreen from "../../screens/giving/GivingSettingsScreen";

import MembersManageScreen from "../../screens/admin/MembersManageScreen";
import BirthdaysScreen from "../../screens/admin/MembersBirthdayScreen";

import NotificationsScreen from "../../screens/notifications/NotificationsScreen";
import RepertoiresScreen from "../../screens/repertoires/RepertoiresScreen";
import RepertoireDetailScreen from "../../screens/repertoires/RepertoireDetailScreen";

const Stack = createNativeStackNavigator();

export default function HomeStack() {
  return (
    <Stack.Navigator>
      <Stack.Screen
        name="Home"
        component={HomeScreen}
        options={{ title: "Início", headerShown: false }}
      />

      <Stack.Screen
        name="Directory"
        component={DirectoryScreen}
        options={{ title: "Diretório" }}
      />

      <Stack.Screen
        name="MembersManage"
        component={MembersManageScreen}
        options={{ title: "Membros" }}
      />

      <Stack.Screen
        name="Birthdays"
        component={BirthdaysScreen}
        options={{ title: "Aniversariantes" }}
      />

      <Stack.Screen
        name="Notifications"
        component={NotificationsScreen}
        options={{ headerShown: false }}
      />

      <Stack.Screen
        name="MemberPublicProfile"
        component={MemberPublicProfileScreen}
        options={{ title: "Perfil" }}
      />

      <Stack.Screen
        name="ChurchProfile"
        component={ChurchProfile}
        options={{ title: "Igreja" }}
      />

      <Stack.Screen
        name="SingWithUs"
        component={RepertoiresScreen}
        options={{ title: "Cante com a gente" }}
      />

      <Stack.Screen
        name="PublicRepertoireDetail"
        component={RepertoireDetailScreen}
        options={{ title: "Músicas do repertório" }}
      />
      <Stack.Screen
        name="Giving"
        component={GivingScreen}
        options={{ title: "Contribuir" }}
      />

      <Stack.Screen
        name="GivingSettings"
        component={GivingSettingsScreen}
        options={{ title: "Configurar contribuição" }}
      />
    </Stack.Navigator>
  );
}
