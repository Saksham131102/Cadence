import { Image } from 'expo-image';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppIcon } from '@/components/app-icon';
import { usePlanner } from '@/context/planner-context';
import { ALGOMASTER_LLD_ITEMS } from '@/data/algomasterLld';
import { HLD_ROADMAP } from '@/data/hldRoadmap';
import { NEETCODE_250 } from '@/data/neetcode250';
import { usePalette } from '@/theme/colors';
import { computeCurrentStreak, getTodayKey } from '@/utils/dateAndPacing';
import { API_BASE_URL, openExternalUrl, PRIVACY_POLICY_URL } from '@/utils/mobile-api';

export function ProfileScreen() {
  const p = usePalette();
  const insets = useSafeAreaInsets();
  const {
    state,
    auth,
    syncStatus,
    canMigrateLocal,
    reminders,
    signInWithGoogle,
    signOut,
    deleteAccount,
    migrateLocalToCloud,
    dismissMigration,
    hydrateFromCloud,
    updateReminders,
    updateSettings,
  } = usePlanner();

  const [authBusy, setAuthBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const streak = computeCurrentStreak(state, getTodayKey());
  const dsaDone = Object.values(state.dsaProgress).filter((x) => x.status === 'done').length;
  const lldDone = Object.values(state.lldProgress).filter((x) => x.status === 'done').length;
  const hldDone = Object.values(state.hldProgress).filter((x) => x.status === 'done').length;

  const handleGoogleSignIn = async () => {
    setAuthBusy(true);
    setNotice(null);
    const res = await signInWithGoogle();
    setAuthBusy(false);
    if (!res.ok && res.error) {
      setNotice(res.error);
    } else if (res.ok) {
      setNotice('Signed in and synced with MongoDB Atlas!');
    }
  };

  const handleToggleWaterReminders = async (val: boolean) => {
    const res = await updateReminders({ ...reminders, waterReminders: val });
    setNotice(res.message);
  };

  const handleToggleGymReminders = async (val: boolean) => {
    const res = await updateReminders({ ...reminders, gymReminders: val });
    setNotice(res.message);
  };

  const confirmDeleteAccount = () => {
    Alert.alert(
      'Delete Account & Cloud Data',
      'This will permanently remove your Google profile, daily logs, workouts, and DSA/LLD/HLD progress from MongoDB Atlas. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete Permanently',
          style: 'destructive',
          onPress: async () => {
            const ok = await deleteAccount();
            setNotice(ok ? 'Account and cloud data permanently deleted.' : 'Failed to delete account.');
          },
        },
      ]
    );
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: p.canvas }}
      contentInsetAdjustmentBehavior="automatic"
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{
        paddingTop: insets.top + 14,
        paddingBottom: insets.bottom + 96,
        paddingHorizontal: 16,
        gap: 14,
      }}
    >
      {/* ACCOUNT & CLOUD SYNC CARD */}
      <View style={[styles.card, { backgroundColor: p.surface, borderColor: p.border }]}>
        <Text style={{ fontSize: 11, fontWeight: '800', color: p.fitness, letterSpacing: 0.6 }}>
          GOOGLE ACCOUNT & MONGODB ATLAS SYNC
        </Text>

        {auth.authenticated && auth.user ? (
          <>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              {auth.user.avatar ? (
                <Image
                  source={{ uri: auth.user.avatar }}
                  style={styles.avatar}
                  contentFit="cover"
                />
              ) : (
                <View style={[styles.avatar, { backgroundColor: p.brandDark, alignItems: 'center', justifyContent: 'center' }]}>
                  <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 18 }}>
                    {auth.user.name.slice(0, 1).toUpperCase()}
                  </Text>
                </View>
              )}
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 16, fontWeight: '800', color: p.text }}>
                  {auth.user.name}
                </Text>
                <Text selectable style={{ fontSize: 12.5, color: p.secondaryText }}>
                  {auth.user.email}
                </Text>
                <Text style={{ fontSize: 11.5, fontWeight: '700', color: p.success, marginTop: 2 }}>
                  {syncStatus === 'saving'
                    ? 'Syncing changes to Atlas…'
                    : syncStatus === 'error'
                    ? 'Sync error — tap Sync Now'
                    : 'Connected to MongoDB Atlas'}
                </Text>
              </View>
            </View>

            {canMigrateLocal && (
              <View
                style={{
                  padding: 12,
                  borderRadius: 12,
                  backgroundColor: p.fitnessBg,
                  borderWidth: 1,
                  borderColor: p.fitnessBorder,
                  gap: 8,
                }}
              >
                <Text style={{ fontSize: 12, color: p.text, lineHeight: 17 }}>
                  Found offline progress saved on this phone. Upload it into your cloud account?
                </Text>
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <Pressable
                    onPress={migrateLocalToCloud}
                    style={[styles.primaryBtn, { backgroundColor: p.fitness, flex: 1 }]}
                  >
                    <Text style={styles.primaryBtnText}>Import to Cloud</Text>
                  </Pressable>
                  <Pressable
                    onPress={dismissMigration}
                    style={[styles.outlineBtn, { borderColor: p.border }]}
                  >
                    <Text style={{ fontSize: 12, fontWeight: '700', color: p.secondaryText }}>Skip</Text>
                  </Pressable>
                </View>
              </View>
            )}

            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Pressable
                onPress={hydrateFromCloud}
                style={[styles.outlineBtn, { flex: 1, backgroundColor: p.subtle, borderColor: p.border }]}
              >
                <AppIcon sf="arrow.clockwise" md="sync" size={16} color={p.fitness} />
                <Text style={{ fontSize: 12.5, fontWeight: '700', color: p.text }}>Sync Now</Text>
              </Pressable>
              <Pressable
                onPress={signOut}
                style={[styles.outlineBtn, { flex: 1, backgroundColor: p.subtle, borderColor: p.border }]}
              >
                <AppIcon sf="rectangle.portrait.and.arrow.right" md="logout" size={16} color={p.danger} />
                <Text style={{ fontSize: 12.5, fontWeight: '700', color: p.danger }}>Sign Out</Text>
              </Pressable>
            </View>
          </>
        ) : (
          <>
            <Text style={{ fontSize: 13, color: p.secondaryText, lineHeight: 19 }}>
              Sign in with Google to sync your workouts, 3L hydration, protein logs, NeetCode 250, LLD, and HLD progress live with your web app at cadence-planner-teal.vercel.app.
            </Text>
            <Pressable
              onPress={handleGoogleSignIn}
              disabled={authBusy}
              style={[styles.primaryBtn, { backgroundColor: p.brandDark, opacity: authBusy ? 0.65 : 1 }]}
            >
              {authBusy ? (
                <ActivityIndicator color="#FFFFFF" size="small" />
              ) : (
                <AppIcon sf="person.badge.key.fill" md="login" size={18} color="#FFFFFF" />
              )}
              <Text style={styles.primaryBtnText}>
                {authBusy ? 'Opening Google Sign-In…' : 'Continue with Google'}
              </Text>
            </Pressable>
          </>
        )}

        {notice && (
          <Text selectable style={{ fontSize: 12, color: p.fitness, fontWeight: '600' }}>
            {notice}
          </Text>
        )}
      </View>

      {/* NATIVE MOBILE PUSH REMINDERS */}
      <View style={[styles.card, { backgroundColor: p.surface, borderColor: p.border }]}>
        <Text style={[styles.cardTitle, { color: p.text }]}>Daily Phone Reminders</Text>

        <View style={styles.switchRow}>
          <View style={{ flex: 1, paddingRight: 10 }}>
            <Text style={{ fontSize: 14, fontWeight: '600', color: p.text }}>
              3L Hydration Check-Ins
            </Text>
            <Text style={{ fontSize: 11.5, color: p.secondaryText }}>
              Daily reminders at 10:00 AM, 1:30 PM, 5:00 PM & 8:30 PM
            </Text>
          </View>
          <Switch
            value={reminders.waterReminders}
            onValueChange={handleToggleWaterReminders}
            trackColor={{ false: p.border, true: p.water }}
          />
        </View>

        <View style={[styles.switchRow, { paddingTop: 10, borderTopWidth: 1, borderTopColor: p.border }]}>
          <View style={{ flex: 1, paddingRight: 10 }}>
            <Text style={{ fontSize: 14, fontWeight: '600', color: p.text }}>
              Mon–Thu 7:30 PM Gym Prep
            </Text>
            <Text style={{ fontSize: 11.5, color: p.secondaryText }}>
              Includes Tue/Wed Office Day dinner chicken shift reminders
            </Text>
          </View>
          <Switch
            value={reminders.gymReminders}
            onValueChange={handleToggleGymReminders}
            trackColor={{ false: p.border, true: p.fitness }}
          />
        </View>
      </View>

      {/* MASTERY OVERVIEW */}
      <View style={[styles.card, { backgroundColor: p.surface, borderColor: p.border }]}>
        <Text style={[styles.cardTitle, { color: p.text }]}>6-Month Progress Summary</Text>
        <View style={styles.statsGrid}>
          {[
            { label: 'Active Streak', val: `${streak}d`, color: p.dsa },
            { label: 'NeetCode 250', val: `${dsaDone}/${NEETCODE_250.length}`, color: p.dsa },
            { label: 'Algomaster LLD', val: `${lldDone}/${ALGOMASTER_LLD_ITEMS.length}`, color: p.lld },
            { label: 'Hello HLD', val: `${hldDone}/${HLD_ROADMAP.length}`, color: p.hld },
          ].map((s) => (
            <View
              key={s.label}
              style={[styles.statBox, { backgroundColor: p.subtle, borderColor: p.border }]}
            >
              <Text style={{ fontSize: 11, fontWeight: '600', color: p.secondaryText }}>{s.label}</Text>
              <Text style={[styles.monoNum, { fontSize: 17, fontWeight: '800', color: s.color, marginTop: 4 }]}>
                {s.val}
              </Text>
            </View>
          ))}
        </View>
      </View>

      {/* DAILY TARGETS */}
      <View style={[styles.card, { backgroundColor: p.surface, borderColor: p.border }]}>
        <Text style={[styles.cardTitle, { color: p.text }]}>Daily Goal Targets</Text>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 11, fontWeight: '600', color: p.secondaryText, marginBottom: 4 }}>
              Water Target (ml)
            </Text>
            <TextInput
              keyboardType="number-pad"
              value={String(state.waterTargetMl)}
              onChangeText={(v) => {
                const n = Number(v);
                if (!Number.isNaN(n) && n >= 500 && n <= 6000) {
                  updateSettings({ waterTargetMl: n });
                }
              }}
              style={[styles.input, styles.monoNum, { backgroundColor: p.subtle, borderColor: p.border, color: p.text }]}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 11, fontWeight: '600', color: p.secondaryText, marginBottom: 4 }}>
              Min Protein (g)
            </Text>
            <TextInput
              keyboardType="number-pad"
              value={String(state.proteinMinGrams)}
              onChangeText={(v) => {
                const n = Number(v);
                if (!Number.isNaN(n) && n >= 30 && n <= 250) {
                  updateSettings({ proteinMinGrams: n });
                }
              }}
              style={[styles.input, styles.monoNum, { backgroundColor: p.subtle, borderColor: p.border, color: p.text }]}
            />
          </View>
        </View>
      </View>

      {/* WEB APP, PRIVACY & PLAY STORE ACCOUNT DELETION */}
      <View style={[styles.card, { backgroundColor: p.surface, borderColor: p.border }]}>
        <Text style={[styles.cardTitle, { color: p.text }]}>Links & Privacy</Text>
        <Pressable
          onPress={() => openExternalUrl(API_BASE_URL)}
          style={[styles.linkRow, { backgroundColor: p.subtle, borderColor: p.border }]}
        >
          <Text style={{ fontSize: 13, fontWeight: '600', color: p.text }}>
            Open Web Dashboard (Excel Sync & Analytics)
          </Text>
          <AppIcon sf="arrow.up.right" md="open-in-new" size={16} color={p.secondaryText} />
        </Pressable>

        <Pressable
          onPress={() => openExternalUrl(PRIVACY_POLICY_URL)}
          style={[styles.linkRow, { backgroundColor: p.subtle, borderColor: p.border }]}
        >
          <Text style={{ fontSize: 13, fontWeight: '600', color: p.text }}>Privacy Policy</Text>
          <AppIcon sf="arrow.up.right" md="open-in-new" size={16} color={p.secondaryText} />
        </Pressable>

        {auth.authenticated && (
          <Pressable
            onPress={confirmDeleteAccount}
            style={[styles.linkRow, { backgroundColor: p.dangerBg, borderColor: p.danger }]}
          >
            <Text style={{ fontSize: 13, fontWeight: '700', color: p.danger }}>
              Delete Account & Cloud Data
            </Text>
            <AppIcon sf="trash" md="delete-forever" size={16} color={p.danger} />
          </Pressable>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 18,
    borderCurve: 'continuous',
    borderWidth: 1,
    padding: 16,
    gap: 12,
  },
  cardTitle: {
    fontSize: 15.5,
    fontWeight: '700',
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
  },
  monoNum: {
    fontVariant: ['tabular-nums'],
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderCurve: 'continuous',
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '700',
  },
  outlineBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  statBox: {
    width: '48.5%',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  input: {
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13.5,
  },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 11,
    borderRadius: 12,
    borderWidth: 1,
  },
});
