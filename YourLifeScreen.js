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
  TouchableOpacity, TextInput, Image, Modal
} from 'react-native';
import { useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';

export default function YourLifeScreen({ userName, userKey }) {
  const [editing, setEditing] = useState(false);
  const [profilePhoto, setProfilePhoto] = useState(null);
  const [facts, setFacts] = useState([]);
  const [lifeMap, setLifeMap] = useState([]);
  const [memories, setMemories] = useState([]);
  const [newFact, setNewFact] = useState('');
  const [newMemoryCaption, setNewMemoryCaption] = useState('');
  const [newLifeMapYear, setNewLifeMapYear] = useState('');
  const [newLifeMapText, setNewLifeMapText] = useState('');
  const [selectedMemory, setSelectedMemory] = useState(null);
  const [selectedProfile, setSelectedProfile] = useState(false);

  const storageKey = `lifeData:${userKey || userName}`;

  useEffect(() => {
    async function loadData() {
      const saved = await AsyncStorage.getItem(storageKey);
      if (saved) {
        const data = JSON.parse(saved);
        if (data.facts) setFacts(data.facts);
        if (data.lifeMap) setLifeMap(data.lifeMap);
        if (data.memories) setMemories(data.memories);
        if (data.profilePhoto) setProfilePhoto(data.profilePhoto);
      }
    }
    loadData();
  }, [storageKey]);

  async function save(updatedFacts, updatedLifeMap, updatedMemories, updatedPhoto) {
    await AsyncStorage.setItem(storageKey, JSON.stringify({
      facts: updatedFacts ?? facts,
      lifeMap: updatedLifeMap ?? lifeMap,
      memories: updatedMemories ?? memories,
      profilePhoto: updatedPhoto ?? profilePhoto,
    }));
  }

  async function pickImage() {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images, allowsEditing: true, aspect: [1, 1], quality: 0.7,
    });
    if (!result.canceled) {
      const uri = await uriToBase64(result.assets[0].uri);
      setProfilePhoto(uri);
      save(facts, lifeMap, memories, uri);
    }
  }

  async function pickLifeMapPhoto(index) {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images, allowsEditing: true, aspect: [1, 1], quality: 0.7,
    });
    if (!result.canceled) {
      const updated = [...lifeMap];
      updated[index].photo = await uriToBase64(result.assets[0].uri);
      setLifeMap(updated);
      save(facts, updated, memories);
    }
  }

  async function pickMemoryPhoto(index) {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images, allowsEditing: true, aspect: [4, 3], quality: 0.7,
    });
    if (!result.canceled) {
      const updated = [...memories];
      updated[index].photo = await uriToBase64(result.assets[0].uri);
      setMemories(updated);
      save(facts, lifeMap, updated);
    }
  }

  function addFact() {
    if (!newFact.trim()) return;
    const updated = [...facts, newFact.trim()];
    setFacts(updated);
    save(updated, lifeMap, memories);
    setNewFact('');
  }

  function deleteFact(index) {
    const updated = facts.filter((_, i) => i !== index);
    setFacts(updated);
    save(updated, lifeMap, memories);
  }

  async function addLifeMapEntry() {
    if (!newLifeMapYear.trim() || !newLifeMapText.trim()) return;
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images, allowsEditing: true, aspect: [1, 1], quality: 0.7,
    });
    const photo = result.canceled ? null : await uriToBase64(result.assets[0].uri);
    const updated = [...lifeMap, { year: newLifeMapYear.trim(), text: newLifeMapText.trim(), photo }]
      .sort((a, b) => parseInt(a.year) - parseInt(b.year));
    setLifeMap(updated);
    save(facts, updated, memories);
    setNewLifeMapYear('');
    setNewLifeMapText('');
  }

  function deleteLifeMapEntry(index) {
    const updated = lifeMap.filter((_, i) => i !== index);
    setLifeMap(updated);
    save(facts, updated, memories);
  }

  async function addMemory() {
    if (!newMemoryCaption.trim()) return;
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images, allowsEditing: true, aspect: [4, 3], quality: 0.7,
    });
    const photo = result.canceled ? null : await uriToBase64(result.assets[0].uri);
    const updated = [...memories, { caption: newMemoryCaption.trim(), photo }];
    setMemories(updated);
    save(facts, lifeMap, updated);
    setNewMemoryCaption('');
  }

  function deleteMemory(index) {
    const updated = memories.filter((_, i) => i !== index);
    setMemories(updated);
    save(facts, lifeMap, updated);
  }

  return (
    <ScrollView style={[styles.container, editing && styles.containerEditing]} showsVerticalScrollIndicator={false}>

      {/* Header + Profile Photo */}
      <View style={styles.headerRow}>
        <TouchableOpacity onPress={editing ? pickImage : (profilePhoto ? () => setSelectedProfile(true) : null)}>
          {profilePhoto ? (
            <Image source={{ uri: profilePhoto }} style={styles.profilePhoto} />
          ) : (
            <View style={styles.profilePhotoPlaceholder}>
              <Text style={styles.profilePhotoHint}>{editing ? 'Tap to add' : 'No photo'}</Text>
            </View>
          )}
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.helloText}>Hello,</Text>
          <Text style={styles.title}>{userName || 'Name'}!</Text>
        </View>
      </View>

      {/* FACTS */}
      <Text style={styles.sectionLabel}>Your Facts</Text>
      <View style={styles.factsBox}>
        {facts.length === 0 && !editing && <Text style={styles.emptyText}>No facts added yet.</Text>}
        {facts.map((fact, i) => (
          <View key={i} style={styles.factRow}>
            <Text style={styles.factText}>{fact}</Text>
            {editing && (
              <TouchableOpacity onPress={() => deleteFact(i)}>
                <Text style={styles.deleteBtn}>X</Text>
              </TouchableOpacity>
            )}
          </View>
        ))}
        {editing && (
          <View style={styles.addRow}>
            <TextInput
              style={styles.addInput}
              placeholder="Add a fact..."
              placeholderTextColor="#A592BC"
              value={newFact}
              onChangeText={setNewFact}
            />
            <TouchableOpacity style={styles.addBtn} onPress={addFact}>
              <Text style={styles.addBtnText}>+</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* LIFEMAP */}
      <Text style={styles.sectionLabel}>Your LifeMap</Text>
      {lifeMap.length === 0 && !editing && <Text style={styles.emptyText}>No life events added yet.</Text>}
      {lifeMap.map((entry, i) => (
        <View key={i} style={styles.lifeMapEntry}>
          <TouchableOpacity
            onPress={editing ? () => pickLifeMapPhoto(i) : null}
            style={styles.lifeMapCircle}
          >
            {entry.photo ? (
              <Image source={{ uri: entry.photo }} style={styles.lifeMapPhoto} />
            ) : (
              <Text style={styles.lifeMapPhotoPlaceholder}>{editing ? 'Add' : '?'}</Text>
            )}
          </TouchableOpacity>
          <View style={styles.lifeMapBubble}>
            <Text style={styles.lifeMapYear}>{entry.year}</Text>
            <Text style={styles.lifeMapText}>{entry.text}</Text>
          </View>
          {editing && (
            <TouchableOpacity onPress={() => deleteLifeMapEntry(i)}>
              <Text style={styles.deleteBtn}>X</Text>
            </TouchableOpacity>
          )}
        </View>
      ))}
      {editing && (
        <View style={styles.addBlock}>
          <TextInput style={styles.addInput} placeholder="Year (e.g. 1990)" placeholderTextColor="#A592BC"
            value={newLifeMapYear} onChangeText={setNewLifeMapYear} keyboardType="numeric" />
          <TextInput style={[styles.addInput, { marginTop: 10 }]} placeholder="What happened?"
            placeholderTextColor="#A592BC" value={newLifeMapText} onChangeText={setNewLifeMapText} />
          <TouchableOpacity style={styles.addBlockBtn} onPress={addLifeMapEntry}>
            <Text style={styles.addBlockBtnText}>+ Add LifeMap Entry</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* MEMORIES */}
      <Text style={styles.sectionLabel}>Recent Memories</Text>
      <View style={styles.memoriesGrid}>
        {memories.length === 0 && !editing && <Text style={styles.emptyText}>No memories added yet.</Text>}
        {memories.map((memory, i) => (
          <View key={i} style={styles.memoryCard}>
            <TouchableOpacity
              onPress={editing ? () => pickMemoryPhoto(i) : () => setSelectedMemory(memory)}
              style={styles.memoryImg}
            >
              {memory.photo ? (
                <Image source={{ uri: memory.photo }} style={styles.memoryPhoto} />
              ) : (
                <Text style={styles.memoryPlaceholder}>{editing ? 'Add photo' : 'No photo'}</Text>
              )}
            </TouchableOpacity>
            <Text style={styles.memoryCaption}>{memory.caption}</Text>
            {editing && (
              <TouchableOpacity style={styles.memoryDelete} onPress={() => deleteMemory(i)}>
                <Text style={styles.deleteBtn}>X</Text>
              </TouchableOpacity>
            )}
          </View>
        ))}
      </View>
      {editing && (
        <View style={styles.addBlock}>
          <TextInput style={styles.addInput} placeholder="Memory caption" placeholderTextColor="#A592BC"
            value={newMemoryCaption} onChangeText={setNewMemoryCaption} />
          <TouchableOpacity style={styles.addBlockBtn} onPress={addMemory}>
            <Text style={styles.addBlockBtnText}>+ Add Memory</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Fullscreen profile modal */}
      <Modal visible={selectedProfile} transparent animationType="fade">
        <View style={styles.photoModal}>
          <TouchableOpacity style={styles.photoModalClose} onPress={() => setSelectedProfile(false)}>
            <Text style={styles.photoModalCloseText}>X</Text>
          </TouchableOpacity>
          {profilePhoto && (
            <Image source={{ uri: profilePhoto }} style={styles.photoModalImage} resizeMode="contain" />
          )}
        </View>
      </Modal>

      {/* Fullscreen memory modal */}
      <Modal visible={!!selectedMemory} transparent animationType="fade">
        <View style={styles.photoModal}>
          <TouchableOpacity style={styles.photoModalClose} onPress={() => setSelectedMemory(null)}>
            <Text style={styles.photoModalCloseText}>X</Text>
          </TouchableOpacity>
          {selectedMemory?.photo && (
            <Image source={{ uri: selectedMemory.photo }} style={styles.photoModalImage} resizeMode="contain" />
          )}
          {selectedMemory?.caption ? (
            <Text style={styles.photoModalCaption}>{selectedMemory.caption}</Text>
          ) : null}
        </View>
      </Modal>

      {/* EDIT / DONE */}
      <TouchableOpacity style={[styles.editBar, editing && styles.doneBar]} onPress={() => setEditing(!editing)}>
        <Text style={styles.editText}>{editing ? 'Done' : 'Edit'}</Text>
      </TouchableOpacity>

      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#E1D5F3', paddingHorizontal: 24 },
  containerEditing: { backgroundColor: '#e8efd2' },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 20, marginTop: 56, marginBottom: 32 },
  profilePhoto: { width: 140, height: 140, borderRadius: 70, borderWidth: 3, borderColor: '#4f398c' },
  profilePhotoPlaceholder: { width: 140, height: 140, borderRadius: 70, backgroundColor: '#4f398c', alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: '#A592BC' },
  profilePhotoHint: { fontSize: 18, color: '#E1D5F3', fontWeight: '700', fontFamily: 'Helvetica', textAlign: 'center' },
  helloText: { fontSize: 42, color: '#4f398c', fontFamily: 'Helvetica', fontWeight: '800', fontStyle: 'italic' },
  title: { fontSize: 42, fontWeight: '800', color: '#120D31', fontFamily: 'Helvetica', lineHeight: 46 },
  sectionLabel: { fontSize: 26, fontWeight: '800', color: '#120D31', fontFamily: 'Helvetica', marginBottom: 14, marginTop: 10 },
  emptyText: { fontSize: 20, color: '#A592BC', fontStyle: 'italic', paddingVertical: 8, fontFamily: 'Helvetica' },
  factsBox: { backgroundColor: '#FFF7D7', borderRadius: 16, padding: 16, marginBottom: 24 },
  factRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: 'rgba(165,146,188,0.2)' },
  factText: { fontSize: 22, color: '#120D31', flex: 1, fontFamily: 'Helvetica', lineHeight: 30 },
  deleteBtn: { color: '#A592BC', fontSize: 22, fontWeight: '700', paddingHorizontal: 10 },
  addRow: { flexDirection: 'row', gap: 10, marginTop: 12 },
  addInput: { flex: 1, backgroundColor: '#fff', borderRadius: 12, padding: 14, fontSize: 20, color: '#120D31', borderWidth: 1, borderColor: 'rgba(165,146,188,0.3)', fontFamily: 'Helvetica' },
  addBtn: { backgroundColor: '#4f398c', borderRadius: 12, width: 52, alignItems: 'center', justifyContent: 'center' },
  addBtnText: { color: '#fff', fontSize: 30, fontWeight: '300' },
  lifeMapEntry: { flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 16 },
  lifeMapCircle: { width: 100, height: 100, borderRadius: 50, borderWidth: 2, borderColor: '#A592BC', backgroundColor: '#F6F2FF', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', flexShrink: 0 },
  lifeMapPhoto: { width: 100, height: 100, borderRadius: 50 },
  lifeMapPhotoPlaceholder: { fontSize: 22, color: '#A592BC', fontFamily: 'Helvetica' },
  lifeMapBubble: { flex: 1, backgroundColor: '#FFF7D7', borderRadius: 14, padding: 16 },
  lifeMapYear: { fontSize: 20, fontWeight: '800', color: '#4f398c', marginBottom: 4, fontFamily: 'Helvetica' },
  lifeMapText: { fontSize: 22, color: '#120D31', fontFamily: 'Helvetica', lineHeight: 30 },
  addBlock: { backgroundColor: '#F6F2FF', borderRadius: 16, padding: 16, marginBottom: 20, borderWidth: 1, borderColor: 'rgba(165,146,188,0.3)' },
  addBlockBtn: { backgroundColor: '#4f398c', borderRadius: 12, padding: 16, alignItems: 'center', marginTop: 12 },
  addBlockBtnText: { color: '#fff', fontWeight: '800', fontSize: 20, fontFamily: 'Helvetica' },
  memoriesGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 20 },
  memoryCard: { width: '47%', backgroundColor: '#fff', borderRadius: 16, overflow: 'hidden' },
  memoryImg: { height: 160, backgroundColor: '#E1D5F3', alignItems: 'center', justifyContent: 'center' },
  memoryPhoto: { width: '100%', height: 160 },
  memoryPlaceholder: { fontSize: 18, color: '#A592BC', fontFamily: 'Helvetica' },
  memoryCaption: { padding: 12, fontSize: 20, color: '#120D31', fontWeight: '600', fontFamily: 'Helvetica' },
  memoryDelete: { position: 'absolute', top: 8, right: 8, backgroundColor: 'rgba(255,255,255,0.9)', borderRadius: 99, width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
  photoModal: { flex: 1, backgroundColor: 'rgba(0,0,0,0.96)', alignItems: 'center', justifyContent: 'center', padding: 24 },
  photoModalClose: { position: 'absolute', top: 56, right: 24, width: 68, height: 68, borderRadius: 34, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center', zIndex: 10 },
  photoModalCloseText: { color: '#fff', fontSize: 30, fontWeight: '800', fontFamily: 'Helvetica' },
  photoModalImage: { width: '100%', height: '65%', borderRadius: 16 },
  photoModalCaption: { color: '#fff', fontSize: 26, fontWeight: '600', fontFamily: 'Helvetica', textAlign: 'center', marginTop: 28, lineHeight: 36 },
  editBar: { backgroundColor: '#4f398c', borderRadius: 16, padding: 20, alignItems: 'center', marginTop: 8 },
  doneBar: { backgroundColor: '#4a7c59' },
  editText: { color: '#fff', fontWeight: '800', fontSize: 24, fontFamily: 'Helvetica' },
});