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

import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, ScrollView, Image } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useState } from 'react';

export default function LoginScreen({ onLogin }) {
  const [isLogin, setIsLogin] = useState(true);
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');

  function normalize(str) {
    return str.trim().toLowerCase().replace(/\s+/g, '');
  }

  async function handleLogin() {
    if (!username || !password) {
      Alert.alert('Missing info', 'Please enter your username and password.');
      return;
    }
    const key = `accounts:${normalize(username)}`;
    const stored = await AsyncStorage.getItem(key);
    if (!stored) {
      Alert.alert('No account found', 'No account with that username. Please set one up first.');
      return;
    }
    const account = JSON.parse(stored);
    if (account.password !== password) {
      Alert.alert('Wrong password', 'Please try again.');
      return;
    }
    const userObj = { username: account.username, displayName: account.displayName };
    await AsyncStorage.setItem('currentUser', JSON.stringify(userObj));
    onLogin(userObj);
  }

  async function handleSetUp() {
    if (!username || !displayName || !password) {
      Alert.alert('Missing info', 'Please fill in all fields.');
      return;
    }
    const key = `accounts:${normalize(username)}`;
    const existing = await AsyncStorage.getItem(key);
    if (existing) {
      Alert.alert('Username taken', 'That username is already in use. Please choose another.');
      return;
    }
    const account = { username: normalize(username), displayName: displayName.trim(), password };
    await AsyncStorage.setItem(key, JSON.stringify(account));
    const userObj = { username: account.username, displayName: account.displayName };
    await AsyncStorage.setItem('currentUser', JSON.stringify(userObj));
    onLogin(userObj);
  }

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">

      {/* Logo area */}
      <View style={styles.logoArea}>
        <Image source={require('../assets/logo.png')} style={styles.logoImage} resizeMode="contain" />
        <Text style={styles.logoName}>Nomi</Text>
        <Text style={styles.tagline}>know me.</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>{isLogin ? 'Welcome back' : 'Create your account'}</Text>

        {!isLogin && (
          <TextInput
            style={styles.input}
            placeholder="Your name (shown in app)"
            placeholderTextColor="#B0A0C8"
            value={displayName}
            onChangeText={setDisplayName}
          />
        )}

        <TextInput
          style={styles.input}
          placeholder="Username"
          placeholderTextColor="#B0A0C8"
          value={username}
          onChangeText={setUsername}
          autoCapitalize="none"
        />
        <TextInput
          style={styles.input}
          placeholder="Password"
          placeholderTextColor="#B0A0C8"
          secureTextEntry
          value={password}
          onChangeText={setPassword}
        />

        {isLogin ? (
          <>
            <TouchableOpacity style={styles.primaryBtn} onPress={handleLogin}>
              <Text style={styles.primaryBtnText}>Login</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.secondaryBtn} onPress={() => setIsLogin(false)}>
              <Text style={styles.secondaryBtnText}>Set Up Account</Text>
            </TouchableOpacity>
          </>
        ) : (
          <>
            <TouchableOpacity style={styles.primaryBtn} onPress={handleSetUp}>
              <Text style={styles.primaryBtnText}>Create Account</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.secondaryBtn} onPress={() => setIsLogin(true)}>
              <Text style={styles.secondaryBtnText}>Back to Login</Text>
            </TouchableOpacity>
          </>
        )}
      </View>

    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: '#1A1035',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
    paddingVertical: 60,
  },
  logoArea: {
    alignItems: 'center',
    marginBottom: 48,
  },
  logoImage: {
    width: 140,
    height: 140,
    marginBottom: 12,
  },
  logoName: {
    fontSize: 64,
    fontWeight: '800',
    color: '#fff',
    fontFamily: 'Helvetica',
    letterSpacing: -2,
    marginBottom: 4,
  },
  tagline: {
    fontSize: 22,
    color: '#CCB8E7',
    fontFamily: 'Helvetica',
    fontStyle: 'italic',
    letterSpacing: 1,
  },
  card: {
    width: '100%',
    backgroundColor: 'rgba(255,255,255,0.07)',
    borderRadius: 24,
    padding: 28,
    borderWidth: 1,
    borderColor: 'rgba(204,184,231,0.2)',
  },
  cardTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#CCB8E7',
    fontFamily: 'Helvetica',
    marginBottom: 24,
    textAlign: 'center',
  },
  input: {
    width: '100%',
    backgroundColor: 'rgba(165,146,188,0.12)',
    borderRadius: 14,
    padding: 20,
    fontSize: 20,
    color: '#fff',
    marginBottom: 14,
    borderWidth: 1,
    borderColor: 'rgba(165,146,188,0.25)',
    fontFamily: 'Helvetica',
  },
  primaryBtn: {
    width: '100%',
    backgroundColor: '#DCE6B7',
    borderRadius: 14,
    padding: 20,
    alignItems: 'center',
    marginBottom: 12,
  },
  primaryBtnText: {
    fontSize: 22,
    fontWeight: '800',
    color: '#1A1035',
    fontFamily: 'Helvetica',
  },
  secondaryBtn: {
    width: '100%',
    backgroundColor: 'transparent',
    borderRadius: 14,
    padding: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(165,146,188,0.3)',
  },
  secondaryBtnText: {
    fontSize: 20,
    fontWeight: '600',
    color: '#CCB8E7',
    fontFamily: 'Helvetica',
  },
});