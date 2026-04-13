import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../hooks/useAuth';
import { colors } from '../theme';

import LoginScreen from '../screens/LoginScreen';
import RegisterScreen from '../screens/RegisterScreen';
import ForgotPasswordScreen from '../screens/ForgotPasswordScreen';
import LeaderboardScreen from '../screens/LeaderboardScreen';
import RoundsScreen from '../screens/RoundsScreen';
import NewRoundScreen from '../screens/NewRoundScreen';
import StatsScreen from '../screens/StatsScreen';
import ProfileScreen from '../screens/ProfileScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopWidth: 0.5,
          borderTopColor: colors.border,
          height: 88,
          paddingBottom: 24,
          paddingTop: 10,
        },
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.gray400,
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
        tabBarIcon: ({ focused, color, size }) => {
          const icons: Record<string, { focused: string; unfocused: string }> = {
            Leaderboard: { focused: 'trophy', unfocused: 'trophy-outline' },
            Rounds: { focused: 'time', unfocused: 'time-outline' },
            NewRound: { focused: 'add-circle', unfocused: 'add-circle-outline' },
            Stats: { focused: 'bar-chart', unfocused: 'bar-chart-outline' },
            Profile: { focused: 'person', unfocused: 'person-outline' },
          };
          const icon = icons[route.name];
          return (
            <Ionicons
              name={(focused ? icon.focused : icon.unfocused) as any}
              size={route.name === 'NewRound' ? 30 : 24}
              color={route.name === 'NewRound' ? colors.primary : color}
            />
          );
        },
      })}
    >
      <Tab.Screen name="Leaderboard" component={LeaderboardScreen} options={{ title: 'Tags' }} />
      <Tab.Screen name="Rounds" component={RoundsScreen} options={{ title: 'Runder' }} />
      <Tab.Screen name="NewRound" component={NewRoundScreen} options={{ title: 'Ny runde' }} />
      <Tab.Screen name="Stats" component={StatsScreen} options={{ title: 'Statistik' }} />
      <Tab.Screen name="Profile" component={ProfileScreen} options={{ title: 'Profil' }} />
    </Tab.Navigator>
  );
}

export default function AppNavigator() {
  const { firebaseUser, loading } = useAuth();

  if (loading) return null;

  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      {firebaseUser ? (
        <Stack.Screen name="Main" component={MainTabs} />
      ) : (
        <>
          <Stack.Screen name="Login" component={LoginScreen} />
          <Stack.Screen name="Register" component={RegisterScreen} />
          <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
        </>
      )}
    </Stack.Navigator>
  );
}
