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

import {
  View, Text, ScrollView, StyleSheet,
  TouchableOpacity, Linking, Modal, TextInput
} from 'react-native';
import { useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function HomeScreen({ userName, userKey, onLogout }) {
  const [homeAddress, setHomeAddress] = useState('');
  const [editingAddress, setEditingAddress] = useState(false);
  const [draftAddress, setDraftAddress] = useState('');
  const [signOutVisible, setSignOutVisible] = useState(false);

  const storageKey = `homeData:${userKey || userName}`;

  useEffect(() => {
    async function load() {
      const saved = await AsyncStorage.getItem(storageKey);
      if (saved) {
        const data = JSON.parse(saved);
        if (data.homeAddress) setHomeAddress(data.homeAddress);
      }
    }
    load();
  }, [storageKey]);

  async function saveAddress(address) {
    setHomeAddress(address);
    await AsyncStorage.setItem(storageKey, JSON.stringify({ homeAddress: address }));
  }

  function openMaps() {
    if (!homeAddress) return;
    const encoded = encodeURIComponent(homeAddress);
    Linking.openURL(`https://maps.google.com/?q=${encoded}`);
  }

  function confirmSignOut() {
    setSignOutVisible(false);
    onLogout();
  }

  const greeting = getGreeting();

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>

      <View style={styles.headerRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.greeting}>{greeting},</Text>
          <Text style={styles.name}>{userName}.</Text>
        </View>
        <TouchableOpacity style={styles.signOutBtn} onPress={() => setSignOutVisible(true)}>
          <Text style={styles.signOutBtnText}>Sign Out</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.dailyCard}>
        <Text style={styles.dailyCardLabel}>TODAY</Text>
        <Text style={styles.dailyCardDate}>{getFullDate()}</Text>
      </View>

      <View style={styles.homeCard}>
        <Text style={styles.homeCardTitle}>Find Your Way Home</Text>
        {homeAddress ? (
          <>
            <Text style={styles.homeAddressText}>{homeAddress}</Text>
            <TouchableOpacity style={styles.mapsBtn} onPress={openMaps}>
              <Text style={styles.mapsBtnText}>Open in Maps</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.editAddressBtn} onPress={() => { setDraftAddress(homeAddress); setEditingAddress(true); }}>
              <Text style={styles.editAddressBtnText}>Edit Address</Text>
            </TouchableOpacity>
          </>
        ) : (
          <>
            <Text style={styles.homeCardHint}>Add your home address so you can always find your way back.</Text>
            <TouchableOpacity style={styles.mapsBtn} onPress={() => { setDraftAddress(''); setEditingAddress(true); }}>
              <Text style={styles.mapsBtnText}>Add Home Address</Text>
            </TouchableOpacity>
          </>
        )}
      </View>

      <View style={styles.videoCard}>
        <View style={styles.videoPlayCircle}>
          <Text style={styles.videoPlayIcon}>play</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.videoTitle}>How to use Nomi</Text>
          <Text style={styles.videoSub}>Watch a 2 minute walkthrough</Text>
        </View>
      </View>

      <View style={styles.logoBlock}>
        <Text style={styles.logoText}>Nomi</Text>
        <Text style={styles.logoTagline}>know me</Text>
      </View>

      <Modal visible={editingAddress} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>Your Home Address</Text>
            <TextInput
              style={styles.modalInput}
              value={draftAddress}
              onChangeText={setDraftAddress}
              placeholder="e.g. 123 Main St, Raleigh, NC 27601"
              placeholderTextColor="#A592BC"
              multiline
            />
            <TouchableOpacity style={styles.modalSaveBtn} onPress={() => { saveAddress(draftAddress.trim()); setEditingAddress(false); }}>
              <Text style={styles.modalSaveBtnText}>Save</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.modalCancelBtn} onPress={() => setEditingAddress(false)}>
              <Text style={styles.modalCancelBtnText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <Modal visible={signOutVisible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>Sign Out?</Text>
            <Text style={styles.modalSubtitle}>Are you sure you want to sign out of Nomi?</Text>
            <TouchableOpacity style={styles.modalSaveBtn} onPress={confirmSignOut}>
              <Text style={styles.modalSaveBtnText}>Yes, Sign Out</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.modalCancelBtn} onPress={() => setSignOutVisible(false)}>
              <Text style={styles.modalCancelBtnText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

function getFullDate() {
  return new Date().toLocaleDateString('en-US', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
  });
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#E1D5F3', padding: 24 },
  headerRow: { flexDirection: 'row', alignItems: 'flex-start', marginTop: 56, marginBottom: 28 },
  signOutBtn: { marginTop: 8, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8, borderWidth: 2, borderColor: 'rgba(165,146,188,0.4)' },
  signOutBtnText: { fontSize: 22, fontWeight: '600', color: '#A592BC', fontFamily: 'Helvetica' },
  greeting: { fontSize: 42, fontWeight: '800', color: '#4f398c', fontFamily: 'Helvetica', fontStyle: 'italic' },
  name: { fontSize: 48, fontWeight: '800', color: '#120D31', lineHeight: 52, fontFamily: 'Helvetica' },
  dailyCard: { backgroundColor: '#120D31', borderRadius: 20, padding: 24, marginBottom: 16 },
  dailyCardLabel: { fontSize: 24, fontWeight: '800', color: '#A592BC', letterSpacing: 3, marginBottom: 6, fontFamily: 'Helvetica' },
  dailyCardDate: { fontSize: 24, fontWeight: '700', color: '#fff', fontFamily: 'Helvetica' },
  homeCard: { backgroundColor: '#FFF7D7', borderRadius: 20, padding: 24, marginBottom: 16 },
  homeCardTitle: { fontSize: 24, fontWeight: '800', color: '#120D31', marginBottom: 12, fontFamily: 'Helvetica' },
  homeAddressText: { fontSize: 26, fontWeight: '700', color: '#120D31', lineHeight: 30, marginBottom: 16, fontFamily: 'Helvetica' },
  homeCardHint: { fontSize: 24, color: '#4f398c', marginBottom: 16, lineHeight: 24, fontFamily: 'Helvetica' },
  mapsBtn: { backgroundColor: '#4f398c', borderRadius: 14, padding: 18, alignItems: 'center', marginBottom: 10 },
  mapsBtnText: { color: '#fff', fontWeight: '800', fontSize: 26, fontFamily: 'Helvetica' },
  editAddressBtn: { alignItems: 'center', padding: 8 },
  editAddressBtnText: { color: '#A592BC', fontSize: 24, fontWeight: '600', fontFamily: 'Helvetica' },
  videoCard: { backgroundColor: '#fff', borderRadius: 20, padding: 20, marginBottom: 16, flexDirection: 'row', alignItems: 'center', gap: 16, borderWidth: 1, borderColor: 'rgba(165,146,188,0.2)' },
  videoPlayCircle: { width: 56, height: 56, borderRadius: 28, backgroundColor: '#4f398c', alignItems: 'center', justifyContent: 'center' },
  videoPlayIcon: { fontSize: 24, color: '#fff', fontWeight: '800', fontFamily: 'Helvetica' },
  videoTitle: { fontSize: 26, fontWeight: '800', color: '#120D31', fontFamily: 'Helvetica', marginBottom: 4 },
  videoSub: { fontSize: 24, color: '#A592BC', fontFamily: 'Helvetica' },
  logoBlock: { alignItems: 'center', paddingVertical: 32 },
  logoText: { fontSize: 64, fontWeight: '800', color: '#4f398c', fontFamily: 'Helvetica', letterSpacing: -2 },
  logoTagline: { fontSize: 26, color: '#A592BC', fontFamily: 'Helvetica', fontStyle: 'italic', letterSpacing: 1, marginTop: -4 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', alignItems: 'center', justifyContent: 'center', padding: 32 },
  modalBox: { backgroundColor: '#fff', borderRadius: 20, padding: 24, width: '100%' },
  modalTitle: { fontSize: 26, fontWeight: '800', color: '#120D31', marginBottom: 6, textAlign: 'center', fontFamily: 'Helvetica' },
  modalSubtitle: { fontSize: 24, color: '#4f398c', textAlign: 'center', marginBottom: 20, fontFamily: 'Helvetica' },
  modalInput: { backgroundColor: '#F6F2FF', borderRadius: 12, padding: 14, fontSize: 24, color: '#120D31', borderWidth: 1, borderColor: 'rgba(165,146,188,0.3)', marginBottom: 16, minHeight: 60, fontFamily: 'Helvetica' },
  modalSaveBtn: { backgroundColor: '#4f398c', borderRadius: 12, padding: 16, alignItems: 'center', marginBottom: 10 },
  modalSaveBtnText: { color: '#fff', fontWeight: '800', fontSize: 26, fontFamily: 'Helvetica' },
  modalCancelBtn: { alignItems: 'center', padding: 10 },
  modalCancelBtnText: { color: '#A592BC', fontWeight: '600', fontSize: 24, fontFamily: 'Helvetica' },
});