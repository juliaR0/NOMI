async function uriToBase64(uri) {
  const response = await fetch(uri);
  const blob = await response.blob();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Text, View, ActivityIndicator, TouchableOpacity, StyleSheet } from 'react-native';
import { useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

import LoginScreen from './screens/LoginScreen';
import HomeScreen from './screens/HomeScreen';
import YourLifeScreen from './screens/YourLifeScreen';
import PeopleScreen from './screens/PeopleScreen';

const Tab = createBottomTabNavigator();

export default function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function checkSession() {
      try {
        const saved = await AsyncStorage.getItem('currentUser');
        if (saved) setUser(JSON.parse(saved));
      } catch (e) {
        console.error('Failed to restore session', e);
      } finally {
        setLoading(false);
      }
    }
    checkSession();
  }, []);

  async function handleLogout() {
    await AsyncStorage.removeItem('currentUser');
    setUser(null);
  }

  if (loading) {
    return (
      <View style={{ flex: 1, backgroundColor: '#120D31', alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator size="large" color="#CCB8E7" />
      </View>
    );
  }

  if (!user) {
    return <LoginScreen onLogin={(userObj) => setUser(userObj)} />;
  }

  return (
    <NavigationContainer>
      <Tab.Navigator
        screenOptions={({ route }) => ({
          tabBarActiveTintColor: '#120D31',
          tabBarInactiveTintColor: '#120D31',
          tabBarStyle: {
            backgroundColor: '#fff',
            borderTopColor: '#A592BC',
            borderTopWidth: 1,
            height: 72,
          },
          tabBarLabelStyle: {
            fontSize: 18,
            fontFamily: 'Helvetica',
            fontWeight: '800',
            textAlign: 'center',
            marginBottom: 8,
            color: '#120D31',
          },
          tabBarIconStyle: { display: 'none' },
          tabBarItemStyle: {
            borderRightWidth: 1,
            borderRightColor: '#A592BC',
          },
          tabBarActiveBackgroundColor: '#e8efd2',
          tabBarInactiveBackgroundColor: '#fff',
          headerShown: false,
        })}
      >
        <Tab.Screen
          name="Home"
          options={{
            tabBarIcon: () => null,
            tabBarLabel: ({ focused }) => (
              <Text style={{ fontSize: 18, fontWeight: '800', color: '#120D31', fontFamily: 'Helvetica', textAlign: 'center' }}>Home</Text>
            ),
          }}
        >
          {() => <HomeScreen userName={user.displayName} userKey={user.username} onLogout={handleLogout} />}
        </Tab.Screen>
        <Tab.Screen
          name="Your Life"
          options={{
            tabBarIcon: () => null,
            tabBarLabel: ({ focused }) => (
              <Text style={{ fontSize: 18, fontWeight: '800', color: '#120D31', fontFamily: 'Helvetica', textAlign: 'center' }}>Your Life</Text>
            ),
          }}
        >
          {() => <YourLifeScreen userName={user.displayName} userKey={user.username} />}
        </Tab.Screen>
        <Tab.Screen
          name="Your People"
          options={{
            tabBarIcon: () => null,
            tabBarLabel: ({ focused }) => (
              <Text style={{ fontSize: 18, fontWeight: '800', color: '#120D31', fontFamily: 'Helvetica', textAlign: 'center' }}>Your People</Text>
            ),
          }}
        >
          {() => <PeopleScreen userName={user.displayName} userKey={user.username} />}
        </Tab.Screen>
      </Tab.Navigator>
    </NavigationContainer>
  );
}
