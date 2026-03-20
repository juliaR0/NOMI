import {
  View, Text, ScrollView, StyleSheet,
  TouchableOpacity, TextInput, Image, Alert, Linking, Modal
} from 'react-native';
import { useState, useEffect, useRef } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';
import { Audio } from 'expo-av';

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

// ─── Voice Note Component ─────────────────────────────────────────────────────
function VoiceNote({ uri, onSave, onDelete, editing }) {
  const [recording, setRecording] = useState(null);
  const [isRecording, setIsRecording] = useState(false);
  const [sound, setSound] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [duration, setDuration] = useState(0);
  const timerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (sound) sound.unloadAsync();
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [sound]);

  async function startRecording() {
    try {
      await Audio.requestPermissionsAsync();
      await Audio.setAudioModeAsync({ allowsRecordingIOS: true, playsInSilentModeIOS: true });
      const { recording } = await Audio.Recording.createAsync(
        Audio.RecordingOptionsPresets.HIGH_QUALITY
      );
      setRecording(recording);
      setIsRecording(true);
      setDuration(0);
      timerRef.current = setInterval(() => setDuration(d => d + 1), 1000);
    } catch (e) {
      Alert.alert('Permission needed', 'Please allow microphone access to record a voice note.');
    }
  }

  async function stopRecording() {
    clearInterval(timerRef.current);
    setIsRecording(false);
    await recording.stopAndUnloadAsync();
    const newUri = recording.getURI();
    setRecording(null);
    setDuration(0);
    onSave(newUri);
  }

  async function playPause() {
    if (isPlaying) {
      await sound.pauseAsync();
      setIsPlaying(false);
      return;
    }
    if (sound) {
      await sound.playFromPositionAsync(0);
      setIsPlaying(true);
      return;
    }
    const { sound: newSound } = await Audio.Sound.createAsync(
      { uri },
      { shouldPlay: true },
      (status) => { if (status.didJustFinish) setIsPlaying(false); }
    );
    setSound(newSound);
    setIsPlaying(true);
  }

  function fmt(secs) {
    return `${Math.floor(secs / 60).toString().padStart(2, '0')}:${(secs % 60).toString().padStart(2, '0')}`;
  }

  if (!uri) {
    return (
      <View style={styles.voiceBox}>
        <Text style={styles.voiceLabel}>VOICE NOTE</Text>
        {!editing ? (
          <Text style={styles.voiceHint}>No voice note recorded yet.</Text>
        ) : isRecording ? (
          <View style={styles.voiceRecordingRow}>
            <Text style={styles.voiceRecordingDot}>*</Text>
            <Text style={styles.voiceRecordingTime}>{fmt(duration)}</Text>
            <TouchableOpacity style={styles.voiceStopBtn} onPress={stopRecording}>
              <Text style={styles.voiceStopBtnText}>Stop</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <TouchableOpacity style={styles.voiceRecordBtn} onPress={startRecording}>
            <Text style={styles.voiceRecordBtnText}>Record Voice Note</Text>
          </TouchableOpacity>
        )}
      </View>
    );
  }

  return (
    <View style={styles.voiceBox}>
      <Text style={styles.voiceLabel}>VOICE NOTE</Text>
      <View style={styles.voicePlayRow}>
        <TouchableOpacity style={styles.voicePlayBtn} onPress={playPause}>
          <Text style={styles.voicePlayBtnText}>{isPlaying ? 'Pause' : 'Play'}</Text>
        </TouchableOpacity>
        {editing && (
          <TouchableOpacity style={styles.voiceDeleteBtn} onPress={onDelete}>
            <Text style={styles.voiceDeleteBtnText}>Delete</Text>
          </TouchableOpacity>
        )}
      </View>
      {editing && !isRecording && (
        <TouchableOpacity style={styles.voiceReRecordBtn} onPress={startRecording}>
          <Text style={styles.voiceReRecordBtnText}>Re-record</Text>
        </TouchableOpacity>
      )}
      {isRecording && (
        <View style={styles.voiceRecordingRow}>
          <Text style={styles.voiceRecordingDot}>*</Text>
          <Text style={styles.voiceRecordingTime}>{fmt(duration)}</Text>
          <TouchableOpacity style={styles.voiceStopBtn} onPress={stopRecording}>
            <Text style={styles.voiceStopBtnText}>Stop</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

// ─── Individual Person Profile ────────────────────────────────────────────────
function PersonProfile({ person, onBack, onUpdate, onDelete }) {
  const [editing, setEditing] = useState(false);
  const [data, setData] = useState({ ...person });
  const [selectedPhoto, setSelectedPhoto] = useState(null);

  function save(updated) { setData(updated); onUpdate(updated); }
  function updateField(field, value) { save({ ...data, [field]: value }); }

  async function pickPhoto() {
    if (!editing) return;
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images, allowsEditing: true, aspect: [1, 1], quality: 0.7,
    });
    if (!result.canceled) updateField('photo', await uriToBase64(result.assets[0].uri));
  }

  async function addMemory() {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images, allowsEditing: true, aspect: [4, 3], quality: 0.7,
    });
    const photo = result.canceled ? null : await uriToBase64(result.assets[0].uri);
    save({ ...data, memories: [...(data.memories || []), { photo, caption: '' }] });
  }

  function updateMemoryCaption(i, caption) {
    const memories = [...(data.memories || [])];
    memories[i] = { ...memories[i], caption };
    save({ ...data, memories });
  }

  function deleteMemory(i) { save({ ...data, memories: (data.memories || []).filter((_, idx) => idx !== i) }); }
  function addFact() { save({ ...data, facts: [...(data.facts || []), ''] }); }
  function updateFact(i, text) { const f = [...(data.facts || [])]; f[i] = text; save({ ...data, facts: f }); }
  function deleteFact(i) { save({ ...data, facts: (data.facts || []).filter((_, idx) => idx !== i) }); }
  function callContact() { if (data.phone) Linking.openURL(`tel:${data.phone}`); }

  return (
    <ScrollView style={[styles.container, editing && styles.containerEditing]}>
      <TouchableOpacity onPress={onBack} style={styles.backBtn}>
        <Text style={styles.backBtnText}>Back</Text>
      </TouchableOpacity>

      <TouchableOpacity
        onPress={editing ? pickPhoto : (data.photo ? () => setSelectedPhoto({ photo: data.photo, caption: data.name }) : null)}
        style={styles.profilePhotoWrap}
      >
        {data.photo ? (
          <Image source={{ uri: data.photo }} style={styles.profilePhoto} />
        ) : (
          <View style={styles.profilePhotoPlaceholder}>
            <Text style={styles.profilePhotoIcon}>person</Text>
            {editing && <Text style={styles.profilePhotoHint}>tap to change</Text>}
          </View>
        )}
      </TouchableOpacity>

      {editing ? (
        <TextInput style={styles.nameInput} value={data.name} onChangeText={(v) => updateField('name', v)}
          placeholder="Name" placeholderTextColor="#A592BC" />
      ) : (
        <Text style={styles.profileName}>{data.name}</Text>
      )}

      {editing ? (
        <TextInput style={styles.relationInput} value={data.relation} onChangeText={(v) => updateField('relation', v)}
          placeholder="e.g. Your DAUGHTER" placeholderTextColor="#A592BC" />
      ) : (
        <View style={styles.relationBadge}>
          <Text style={styles.relationBadgeText}>{data.relation || 'Add relation'}</Text>
        </View>
      )}

      {/* Edit mode instructions blurb */}
      {editing && (
        <View style={styles.editBlurb}>
          <Text style={styles.editBlurbTitle}>Editing this person</Text>
          <Text style={styles.editBlurbText}>
            Tap the photo to change it{'\n'}
            Update the name and relation label above{'\n'}
            Record a voice note - the resident can tap Play to hear a familiar voice{'\n'}
            Add personal facts, contact info, and shared memories{'\n'}
            Tap Done when finished
          </Text>
        </View>
      )}

      <VoiceNote
        uri={data.voiceNote}
        editing={editing}
        onSave={(uri) => updateField('voiceNote', uri)}
        onDelete={() => updateField('voiceNote', null)}
      />

      <Text style={styles.sectionLabel}>Facts & Notes:</Text>
      <View style={styles.factsBox}>
        {(data.facts || []).length === 0 && !editing && <Text style={styles.emptyText}>No facts added yet.</Text>}
        {(data.facts || []).map((fact, i) => (
          <View key={i} style={styles.factRow}>
            {editing ? (
              <TextInput style={styles.factInput} value={fact} onChangeText={(v) => updateFact(i, v)}
                placeholder="e.g. Loves to play cards together" placeholderTextColor="#A592BC" />
            ) : (
              <Text style={styles.factText}>{fact}</Text>
            )}
            {editing && <TouchableOpacity onPress={() => deleteFact(i)}><Text style={styles.deleteBtn}>X</Text></TouchableOpacity>}
          </View>
        ))}
        {editing && (
          <TouchableOpacity style={styles.addFactBtn} onPress={addFact}>
            <Text style={styles.addFactBtnText}>+ Add fact</Text>
          </TouchableOpacity>
        )}
      </View>

      <Text style={styles.sectionLabel}>Contact Info:</Text>
      <View style={styles.contactBox}>
        {editing ? (
          <>
            <TextInput style={styles.contactInput} value={data.phone} onChangeText={(v) => updateField('phone', v)}
              placeholder="Phone number" placeholderTextColor="#A592BC" keyboardType="phone-pad" />
            <TextInput style={[styles.contactInput, { marginTop: 8 }]} value={data.email}
              onChangeText={(v) => updateField('email', v)} placeholder="Email address"
              placeholderTextColor="#A592BC" keyboardType="email-address" />
          </>
        ) : (
          <>
            {data.phone ? (
              <TouchableOpacity style={styles.contactBtn} onPress={callContact}>
                <Text style={styles.contactBtnText}>Call: {data.phone}</Text>
              </TouchableOpacity>
            ) : <Text style={styles.emptyText}>No contact info added.</Text>}
            {data.email ? <Text style={styles.contactEmailText}>Email: {data.email}</Text> : null}
          </>
        )}
      </View>

      <Text style={styles.sectionLabel}>Memories:</Text>
      <View style={styles.memoriesGrid}>
        {(data.memories || []).length === 0 && !editing && <Text style={styles.emptyText}>No memories added yet.</Text>}
        {(data.memories || []).map((memory, i) => (
          <View key={i} style={styles.memoryCard}>
            <TouchableOpacity
              onPress={editing ? null : () => setSelectedPhoto(memory)}
            >
              {memory.photo ? (
                <Image source={{ uri: memory.photo }} style={styles.memoryPhoto} />
              ) : (
                <View style={styles.memoryPhotoPlaceholder}><Text style={{ fontSize: 16 }}>No photo</Text></View>
              )}
            </TouchableOpacity>
            {editing ? (
              <TextInput style={styles.memoryCaptionInput} value={memory.caption}
                onChangeText={(v) => updateMemoryCaption(i, v)} placeholder="Caption" placeholderTextColor="#A592BC" />
            ) : (
              <Text style={styles.memoryCaption}>{memory.caption}</Text>
            )}
            {editing && (
              <TouchableOpacity style={styles.memoryDeleteBtn} onPress={() => deleteMemory(i)}>
                <Text style={styles.deleteBtn}>X</Text>
              </TouchableOpacity>
            )}
          </View>
        ))}
      </View>

      {/* Fullscreen photo modal */}
      <Modal visible={!!selectedPhoto} transparent animationType="fade">
        <View style={styles.photoModal}>
          <TouchableOpacity style={styles.photoModalClose} onPress={() => setSelectedPhoto(null)}>
            <Text style={styles.photoModalCloseText}>X</Text>
          </TouchableOpacity>
          {selectedPhoto?.photo && (
            <Image source={{ uri: selectedPhoto.photo }} style={styles.photoModalImage} resizeMode="contain" />
          )}
          {selectedPhoto?.caption ? (
            <Text style={styles.photoModalCaption}>{selectedPhoto.caption}</Text>
          ) : null}
        </View>
      </Modal>
      {editing && (
        <TouchableOpacity style={styles.addBlockBtn} onPress={addMemory}>
          <Text style={styles.addBlockBtnText}>+ Add Memory (picks photo)</Text>
        </TouchableOpacity>
      )}

      <TouchableOpacity style={[styles.editBar, editing && styles.doneBar]} onPress={() => setEditing(!editing)}>
        <Text style={styles.editText}>{editing ? 'Done' : 'Edit'}</Text>
      </TouchableOpacity>

      {editing && (
        <TouchableOpacity style={styles.deletePersonBtn} onPress={() =>
          Alert.alert('Remove Person', `Remove ${data.name} from Your People?`, [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Remove', style: 'destructive', onPress: onDelete },
          ])
        }>
          <Text style={styles.deletePersonText}>Remove from Your People</Text>
        </TouchableOpacity>
      )}
      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

// ─── People List ──────────────────────────────────────────────────────────────
export default function PeopleScreen({ userName, userKey }) {
  const [people, setPeople] = useState([]);
  const [selectedIndex, setSelectedIndex] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const storageKey = `peopleData:${userKey || userName}`;

  useEffect(() => {
    async function load() {
      const saved = await AsyncStorage.getItem(storageKey);
      if (saved) setPeople(JSON.parse(saved));
    }
    load();
  }, [storageKey]);

  async function savePeople(updated) {
    setPeople(updated);
    await AsyncStorage.setItem(storageKey, JSON.stringify(updated));
  }

  async function addPerson() {
    const newPerson = {
      id: Date.now().toString(), name: 'New Person', relation: '',
      phone: '', email: '', photo: null, voiceNote: null, facts: [], memories: [],
    };
    const updated = [...people, newPerson];
    await savePeople(updated);
    setSelectedIndex(updated.length - 1);
  }

  function updatePerson(index, updated) {
    const newPeople = [...people];
    newPeople[index] = updated;
    savePeople(newPeople);
  }

  function deletePerson(index) {
    savePeople(people.filter((_, i) => i !== index));
    setSelectedIndex(null);
  }

  if (selectedIndex !== null && people[selectedIndex]) {
    return (
      <PersonProfile
        person={people[selectedIndex]}
        onBack={() => setSelectedIndex(null)}
        onUpdate={(updated) => updatePerson(selectedIndex, updated)}
        onDelete={() => deletePerson(selectedIndex)}
      />
    );
  }

  const filteredPeople = people.filter(p =>
    p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (p.relation && p.relation.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Your People</Text>
        <TouchableOpacity style={styles.addBtn} onPress={addPerson}>
          <Text style={styles.addBtnText}>+</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.searchBar}>
        <Text style={styles.searchIcon}>Search</Text>
        <TextInput
          style={styles.searchInput}
          placeholder="search by name or relation"
          placeholderTextColor="#A592BC"
          value={searchQuery}
          onChangeText={setSearchQuery}
          clearButtonMode="while-editing"
        />
      </View>

      {people.length === 0 && (
        <View style={styles.emptyState}>
          <Text style={styles.emptyStateIcon}>Your People</Text>
          <Text style={styles.emptyStateText}>No people added yet.</Text>
          <Text style={styles.emptyStateHint}>Tap + to add someone important to you.</Text>
        </View>
      )}

      {searchQuery.length > 0 && filteredPeople.length === 0 && (
        <View style={styles.emptyState}>
          <Text style={styles.emptyStateIcon}>Search</Text>
          <Text style={styles.emptyStateText}>No results for "{searchQuery}"</Text>
        </View>
      )}

      {filteredPeople.map((person) => {
        const realIndex = people.findIndex(p => p.id === person.id);
        return (
          <TouchableOpacity key={person.id} style={styles.personRow} onPress={() => setSelectedIndex(realIndex)}>
            {person.photo ? (
              <Image source={{ uri: person.photo }} style={styles.personCircle} />
            ) : (
              <View style={[styles.personCircle, styles.personCirclePlaceholder]}>
                <Text style={{ fontSize: 24 }}>person</Text>
              </View>
            )}
            <View style={styles.personInfo}>
              <Text style={styles.personName}>{person.name}</Text>
              {person.relation ? <Text style={styles.personRelation}>{person.relation}</Text> : null}
            </View>
            
            <Text style={styles.chevron}>{">"}</Text>
          </TouchableOpacity>
        );
      })}
      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#E1D5F3', padding: 24 },
  containerEditing: { backgroundColor: '#e8efd2' },
  searchBar: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: 14, paddingHorizontal: 14, paddingVertical: 10, marginBottom: 16, borderWidth: 1, borderColor: 'rgba(165,146,188,0.3)', gap: 8 },
  searchIcon: { fontSize: 16 },
  searchInput: { flex: 1, fontSize: 22, color: '#120D31' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 48, marginBottom: 24 },
  title: { fontSize: 28, fontWeight: '800', color: '#120D31' },
  addBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#4f398c', alignItems: 'center', justifyContent: 'center' },
  addBtnText: { color: '#fff', fontSize: 30, fontWeight: '300', lineHeight: 30 },
  personRow: { flexDirection: 'row', alignItems: 'center', gap: 16, backgroundColor: '#F6F2FF', borderRadius: 16, padding: 14, marginBottom: 12 },
  personCircle: { width: 100, height: 100, borderRadius: 50, borderWidth: 2, borderColor: '#A592BC' },
  personCirclePlaceholder: { backgroundColor: '#E1D5F3', alignItems: 'center', justifyContent: 'center' },
  personInfo: { flex: 1, gap: 4 },
  personName: { fontSize: 22, fontWeight: '800', color: '#120D31' },
  personRelation: { fontSize: 22, color: '#4f398c', fontWeight: '600' },
  voiceIndicator: { fontSize: 16 },
  chevron: { fontSize: 22, color: '#A592BC', fontWeight: '300' },
  emptyState: { alignItems: 'center', paddingTop: 80, gap: 10 },
  emptyStateIcon: { fontSize: 48 },
  emptyStateText: { fontSize: 28, fontWeight: '700', color: '#120D31' },
  emptyStateHint: { fontSize: 22, color: '#4f398c', textAlign: 'center' },
  backBtn: { marginTop: 48, marginBottom: 16 },
  backBtnText: { fontSize: 22, color: '#4f398c', fontWeight: '700' },
  profilePhotoWrap: { alignItems: 'center', marginBottom: 16 },
  profilePhoto: { width: 160, height: 160, borderRadius: 80, borderWidth: 3, borderColor: '#4f398c' },
  profilePhotoPlaceholder: { width: 160, height: 160, borderRadius: 80, backgroundColor: '#4f398c', alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: '#A592BC' },
  profilePhotoIcon: { fontSize: 64 },
  profilePhotoHint: { fontSize: 22, color: '#E1D5F3', fontWeight: '700' },
  profileName: { fontSize: 30, fontWeight: '800', color: '#120D31', textAlign: 'center', marginBottom: 10 },
  nameInput: { fontSize: 22, fontWeight: '800', color: '#120D31', textAlign: 'center', marginBottom: 10, backgroundColor: '#fff', borderRadius: 12, padding: 10, borderWidth: 1, borderColor: 'rgba(165,146,188,0.3)' },
  relationBadge: { alignSelf: 'center', backgroundColor: '#DCE6B7e8efd2', borderRadius: 20, paddingHorizontal: 20, paddingVertical: 8, marginBottom: 20 },
  relationBadgeText: { fontSize: 22, fontWeight: '800', color: '#120D31', textTransform: 'uppercase' },
  relationInput: { alignSelf: 'center', width: '70%', backgroundColor: '#fff', borderRadius: 12, padding: 10, fontSize: 22, fontWeight: '700', color: '#120D31', textAlign: 'center', marginBottom: 20, borderWidth: 1, borderColor: 'rgba(165,146,188,0.3)' },
  editBlurb: { backgroundColor: '#F6F2FF', borderRadius: 14, padding: 16, marginBottom: 20, borderLeftWidth: 3, borderLeftColor: '#4f398c' },
  editBlurbTitle: { fontSize: 22, fontWeight: '800', color: '#4f398c', marginBottom: 8 },
  editBlurbText: { fontSize: 22, color: '#483C61', lineHeight: 22 },
  voiceBox: { backgroundColor: '#F6F2FF', borderRadius: 14, padding: 16, marginBottom: 20, borderWidth: 1, borderColor: 'rgba(165,146,188,0.3)', gap: 10 },
  voiceLabel: { fontSize: 22, fontWeight: '800', color: '#4f398c', letterSpacing: 1 },
  voiceHint: { fontSize: 22, color: '#A592BC' },
  voiceRecordBtn: { backgroundColor: '#4f398c', borderRadius: 10, padding: 12, alignItems: 'center' },
  voiceRecordBtnText: { color: '#fff', fontWeight: '800', fontSize: 14 },
  voiceRecordingRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  voiceRecordingDot: { fontSize: 22, color: '#cc4444' },
  voiceRecordingTime: { fontSize: 22, fontWeight: '700', color: '#120D31', flex: 1 },
  voiceStopBtn: { backgroundColor: '#cc4444', borderRadius: 10, paddingHorizontal: 16, paddingVertical: 8 },
  voiceStopBtnText: { color: '#fff', fontWeight: '800', fontSize: 13 },
  voicePlayRow: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  voicePlayBtn: { flex: 1, backgroundColor: '#e8efd2', borderRadius: 10, padding: 12, alignItems: 'center' },
  voicePlayBtnText: { color: '#120D31', fontWeight: '800', fontSize: 14 },
  voiceDeleteBtn: { backgroundColor: '#cc4444(204, 68, 68, 0.1)', borderRadius: 10, paddingHorizontal: 14, paddingVertical: 12, borderWidth: 1, borderColor: 'rgba(204,68,68,0.3)' },
  voiceDeleteBtnText: { color: '#ffffff', fontWeight: '700', fontSize: 13 },
  voiceReRecordBtn: { alignItems: 'center', padding: 6 },
  voiceReRecordBtnText: { color: '#A592BC', fontSize: 22, fontWeight: '600' },
  sectionLabel: { fontSize: 22, fontWeight: '700', color: '#120D31', marginBottom: 10, marginTop: 4 },
  factsBox: { backgroundColor: '#FFF7D7', borderRadius: 12, padding: 12, marginBottom: 20 },
  factRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: 'rgba(165,146,188,0.2)', gap: 8 },
  factText: { fontSize: 22, color: '#120D31', flex: 1 },
  factInput: { flex: 1, backgroundColor: '#fff', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6, fontSize: 22, color: '#120D31', borderWidth: 1, borderColor: 'rgba(165,146,188,0.3)' },
  addFactBtn: { marginTop: 10, padding: 8, alignItems: 'center', backgroundColor: '#4f398c', borderRadius: 10 },
  addFactBtnText: { color: '#fff', fontWeight: '800', fontSize: 13 },
  deleteBtn: { color: '#A592BC', fontSize: 22, fontWeight: '700', paddingHorizontal: 8 },
  contactBox: { backgroundColor: '#F6F2FF', borderRadius: 12, padding: 12, marginBottom: 20 },
  contactBtn: { backgroundColor: '#e8efd2', borderRadius: 10, padding: 14, alignItems: 'center' },
  contactBtnText: { fontSize: 22, fontWeight: '800', color: '#120D31' },
  contactEmailText: { fontSize: 22, color: '#4f398c', marginTop: 8, textAlign: 'center' },
  contactInput: { backgroundColor: '#fff', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 8, fontSize: 22, color: '#120D31', borderWidth: 1, borderColor: 'rgba(165,146,188,0.3)' },
  memoriesGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 12 },
  memoryCard: { width: '47%', backgroundColor: '#fff', borderRadius: 14, overflow: 'hidden' },
  memoryPhoto: { width: '100%', height: 90 },
  memoryPhotoPlaceholder: { height: 160, backgroundColor: '#E1D5F3', alignItems: 'center', justifyContent: 'center' },
  memoryCaption: { padding: 8, fontSize: 22, color: '#120D31', fontWeight: '600' },
  memoryCaptionInput: { padding: 8, fontSize: 22, color: '#120D31', borderTopWidth: 1, borderTopColor: 'rgba(165,146,188,0.2)' },
  memoryDeleteBtn: { position: 'absolute', top: 4, right: 4, backgroundColor: 'rgba(255,255,255,0.9)', borderRadius: 99, width: 24, height: 24, alignItems: 'center', justifyContent: 'center' },
  addBlockBtn: { backgroundColor: '#4f398c', borderRadius: 10, padding: 12, alignItems: 'center', marginBottom: 16 },
  addBlockBtnText: { color: '#fff', fontWeight: '800', fontSize: 14 },
  emptyText: { fontSize: 22, color: '#A592BC', fontStyle: 'italic', paddingVertical: 4 },
  editBar: { backgroundColor: '#4f398c', borderRadius: 12, padding: 16, alignItems: 'center', marginTop: 8 },
  doneBar: { backgroundColor: '#4a7c59' },
  editText: { color: '#fff', fontWeight: '800', fontSize: 24, letterSpacing: 2 },
  deletePersonBtn: { backgroundColor: '#cc4444', borderRadius: 12, padding: 18, alignItems: 'center', marginTop: 10, borderWidth: 1, borderColor: '#cc4444' },
  deletePersonText: { color: '#ffffff', fontWeight: '700', fontSize: 22 },
  photoModal: { flex: 1, backgroundColor: 'rgba(0,0,0,0.96)', alignItems: 'center', justifyContent: 'center', padding: 24 },
  photoModalClose: { position: 'absolute', top: 56, right: 24, width: 64, height: 64, borderRadius: 32, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center', zIndex: 10 },
  photoModalCloseText: { color: '#fff', fontSize: 32, fontWeight: '800' },
  photoModalImage: { width: '100%', height: '65%', borderRadius: 16 },
  photoModalCaption: { color: '#fff', fontSize: 26, fontWeight: '600', textAlign: 'center', marginTop: 28, lineHeight: 36 },
});