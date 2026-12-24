import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppIcon } from '@/components/app-icon';
import { usePlanner } from '@/context/planner-context';
import { ALGOMASTER_LLD_ITEMS, LLD_MONTH_LABELS } from '@/data/algomasterLld';
import { HLD_PHASES, HLD_ROADMAP } from '@/data/hldRoadmap';
import { usePalette } from '@/theme/colors';
import type { HLDItem, LLDItem } from '@/types/planner';
import {
  formatShortDate,
  getDailyHLDInfo,
  getDailyLLDInfo,
  getLLDTargetDate,
} from '@/utils/dateAndPacing';
import { openExternalUrl } from '@/utils/mobile-api';

const DRILL_STEPS = [
  '1. Requirements & Scale',
  '2. Core Entities & API',
  '3. High-Level Design',
  '4. Deep Dives & Scale',
] as const;

export function DesignScreen() {
  const p = usePalette();
  const insets = useSafeAreaInsets();
  const {
    state,
    selectedDate,
    setLLDStatus,
    setHLDStatus,
    toggleHLDDrillStep,
    setDailyOverride,
  } = usePlanner();

  const [mode, setMode] = useState<'lld' | 'hld'>('lld');
  const [search, setSearch] = useState('');
  const [lldMonth, setLldMonth] = useState<'All' | 1 | 2 | 3 | 4 | 5 | 6>('All');
  const [hldPhase, setHldPhase] = useState<'All' | 1 | 2 | 3 | 4>('All');
  const [expandedHldId, setExpandedHldId] = useState<string | null>(null);

  const lldPacing = getDailyLLDInfo(state, selectedDate);
  const hldInfo = getDailyHLDInfo(state, selectedDate);

  const filteredLld = useMemo(() => {
    const q = search.trim().toLowerCase();
    return ALGOMASTER_LLD_ITEMS.filter((item) => {
      if (lldMonth !== 'All' && item.month !== lldMonth) return false;
      if (q && !item.title.toLowerCase().includes(q) && !item.keyFocus.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [search, lldMonth]);

  const filteredHld = useMemo(() => {
    const q = search.trim().toLowerCase();
    return HLD_ROADMAP.filter((item) => {
      if (hldPhase !== 'All' && item.phase !== hldPhase) return false;
      if (
        q &&
        !item.title.toLowerCase().includes(q) &&
        !item.summary.toLowerCase().includes(q) &&
        !item.patterns.some((pat) => pat.toLowerCase().includes(q))
      ) {
        return false;
      }
      return true;
    });
  }, [search, hldPhase]);

  const headerNode = (
    <View style={{ gap: 12, marginBottom: 12 }}>
      <View style={[styles.card, { backgroundColor: p.surface, borderColor: p.border }]}>
        <View style={[styles.segmented, { backgroundColor: p.subtle, borderColor: p.border }]}>
          <Pressable
            onPress={() => setMode('lld')}
            style={[
              styles.segmentBtn,
              mode === 'lld' && { backgroundColor: p.lld },
            ]}
          >
            <Text style={{ fontSize: 12.5, fontWeight: '700', color: mode === 'lld' ? '#FFFFFF' : p.secondaryText }}>
              Algomaster LLD ({lldPacing.completedCount}/{lldPacing.totalCount})
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setMode('hld')}
            style={[
              styles.segmentBtn,
              mode === 'hld' && { backgroundColor: p.hld },
            ]}
          >
            <Text style={{ fontSize: 12.5, fontWeight: '700', color: mode === 'hld' ? '#FFFFFF' : p.secondaryText }}>
              Hello Interview HLD ({hldInfo.completedCount}/{hldInfo.totalCount})
            </Text>
          </Pressable>
        </View>

        {mode === 'lld' ? (
          <>
            <View style={styles.rowBetween}>
              <View>
                <Text style={{ fontSize: 11, fontWeight: '800', color: p.lld }}>
                  6-MONTH ROADMAP • WEEK {lldPacing.currentWeek}/26
                </Text>
                <Text style={{ fontSize: 13, color: p.secondaryText, marginTop: 2 }}>
                  Pace: <Text style={{ fontWeight: '700', color: p.text }}>{lldPacing.paceStatus}</Text> • Finish by {lldPacing.targetEndDate}
                </Text>
              </View>
            </View>

            <View style={styles.chipRow}>
              <Pressable
                onPress={() => setLldMonth('All')}
                style={[
                  styles.chip,
                  {
                    backgroundColor: lldMonth === 'All' ? p.lld : p.subtle,
                    borderColor: lldMonth === 'All' ? p.lld : p.border,
                  },
                ]}
              >
                <Text style={{ fontSize: 11, fontWeight: '700', color: lldMonth === 'All' ? '#FFFFFF' : p.secondaryText }}>
                  All 6 Mo
                </Text>
              </Pressable>
              {([1, 2, 3, 4, 5, 6] as const).map((m) => (
                <Pressable
                  key={m}
                  onPress={() => setLldMonth(lldMonth === m ? 'All' : m)}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: lldMonth === m ? p.lld : p.subtle,
                      borderColor: lldMonth === m ? p.lld : p.border,
                    },
                  ]}
                >
                  <Text style={{ fontSize: 11, fontWeight: '700', color: lldMonth === m ? '#FFFFFF' : p.secondaryText }}>
                    M{m}
                  </Text>
                </Pressable>
              ))}
            </View>
            {lldMonth !== 'All' && (
              <Text style={{ fontSize: 11.5, color: p.lld, fontWeight: '600' }}>
                {LLD_MONTH_LABELS[lldMonth].title} — {LLD_MONTH_LABELS[lldMonth].subtitle}
              </Text>
            )}
          </>
        ) : (
          <>
            <Text style={{ fontSize: 11, fontWeight: '800', color: p.hld }}>
              POWERED BY HELLO INTERVIEW + ALGOMASTER
            </Text>
            <View style={styles.chipRow}>
              <Pressable
                onPress={() => setHldPhase('All')}
                style={[
                  styles.chip,
                  {
                    backgroundColor: hldPhase === 'All' ? p.hld : p.subtle,
                    borderColor: hldPhase === 'All' ? p.hld : p.border,
                  },
                ]}
              >
                <Text style={{ fontSize: 11, fontWeight: '700', color: hldPhase === 'All' ? '#FFFFFF' : p.secondaryText }}>
                  All Phases
                </Text>
              </Pressable>
              {HLD_PHASES.map((ph) => (
                <Pressable
                  key={ph.phase}
                  onPress={() => setHldPhase(hldPhase === ph.phase ? 'All' : ph.phase)}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: hldPhase === ph.phase ? p.hld : p.subtle,
                      borderColor: hldPhase === ph.phase ? p.hld : p.border,
                    },
                  ]}
                >
                  <Text style={{ fontSize: 11, fontWeight: '700', color: hldPhase === ph.phase ? '#FFFFFF' : p.secondaryText }}>
                    Phase {ph.phase}
                  </Text>
                </Pressable>
              ))}
            </View>
          </>
        )}

        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder={
            mode === 'lld'
              ? 'Search LLD lessons, patterns, Parking Lot, Elevator...'
              : 'Search HLD problems, Ticketmaster, Uber, Kafka...'
          }
          placeholderTextColor={p.mutedText}
          style={[styles.input, { backgroundColor: p.subtle, borderColor: p.border, color: p.text }]}
        />
      </View>
    </View>
  );

  const renderLLDItem = ({ item }: { item: LLDItem }) => {
    const isDone = state.lldProgress[item.id]?.status === 'done';
    const isPinned = lldPacing.item.id === item.id;
    const due = formatShortDate(getLLDTargetDate(state.startDate, item.order));

    return (
      <View
        style={[
          styles.itemCard,
          {
            backgroundColor: isDone ? p.successBg : p.surface,
            borderColor: isDone ? p.success : p.border,
          },
        ]}
      >
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10 }}>
          <Pressable
            onPress={() => setLLDStatus(item.id, isDone ? 'todo' : 'done', selectedDate)}
            hitSlop={8}
            style={{ marginTop: 2 }}
          >
            <AppIcon
              sf={isDone ? 'checkmark.circle.fill' : 'circle'}
              md={isDone ? 'check-circle' : 'radio-button-unchecked'}
              size={22}
              color={isDone ? p.success : p.mutedText}
            />
          </Pressable>
          <View style={{ flex: 1, gap: 4 }}>
            <View style={styles.rowBetween}>
              <Text style={[styles.monoNum, { fontSize: 11, fontWeight: '700', color: p.lld }]}>
                Wk {item.week} • {item.type} • Due {due}
              </Text>
              <Pressable
                onPress={() => setDailyOverride(selectedDate, 'lld', item.id)}
                hitSlop={8}
              >
                <AppIcon sf="pin.fill" md="push-pin" size={15} color={isPinned ? p.lld : p.mutedText} />
              </Pressable>
            </View>
            <Text
              style={{
                fontSize: 14.5,
                fontWeight: '700',
                color: p.text,
                textDecorationLine: isDone ? 'line-through' : 'none',
              }}
            >
              {item.title}
            </Text>
            <Text style={{ fontSize: 12, color: p.secondaryText, lineHeight: 17 }}>
              {item.keyFocus}
            </Text>

            <View style={{ flexDirection: 'row', gap: 8, marginTop: 6 }}>
              <Pressable
                onPress={() => openExternalUrl(item.algomasterUrl)}
                style={[styles.linkBtn, { backgroundColor: p.lld }]}
              >
                <Text style={{ fontSize: 11.5, fontWeight: '700', color: '#FFFFFF' }}>AlgoMaster</Text>
                <AppIcon sf="arrow.up.right" md="open-in-new" size={12} color="#FFFFFF" />
              </Pressable>
              {item.githubUrl && (
                <Pressable
                  onPress={() => openExternalUrl(item.githubUrl!)}
                  style={[styles.linkBtn, { backgroundColor: p.subtle, borderWidth: 1, borderColor: p.border }]}
                >
                  <Text style={{ fontSize: 11.5, fontWeight: '700', color: p.text }}>GitHub Code</Text>
                  <AppIcon sf="arrow.up.right" md="open-in-new" size={12} color={p.secondaryText} />
                </Pressable>
              )}
            </View>
          </View>
        </View>
      </View>
    );
  };

  const renderHLDItem = ({ item }: { item: HLDItem }) => {
    const prog = state.hldProgress[item.id];
    const isDone = prog?.status === 'done';
    const isPinned = hldInfo.item.id === item.id;
    const expanded = expandedHldId === item.id;
    const checklist = prog?.checklist ?? [false, false, false, false];
    const drillDone = checklist.filter(Boolean).length;

    return (
      <View
        style={[
          styles.itemCard,
          {
            backgroundColor: isDone ? p.successBg : p.surface,
            borderColor: isDone ? p.success : p.border,
          },
        ]}
      >
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10 }}>
          <Pressable
            onPress={() => setHLDStatus(item.id, isDone ? 'todo' : 'done', selectedDate)}
            hitSlop={8}
            style={{ marginTop: 2 }}
          >
            <AppIcon
              sf={isDone ? 'checkmark.circle.fill' : 'circle'}
              md={isDone ? 'check-circle' : 'radio-button-unchecked'}
              size={22}
              color={isDone ? p.success : p.mutedText}
            />
          </Pressable>
          <View style={{ flex: 1, gap: 4 }}>
            <View style={styles.rowBetween}>
              <Text style={[styles.monoNum, { fontSize: 11, fontWeight: '700', color: p.hld }]}>
                #{item.order} • {item.category} • {item.difficulty}
              </Text>
              <Pressable
                onPress={() => setDailyOverride(selectedDate, 'hld', item.id)}
                hitSlop={8}
              >
                <AppIcon sf="pin.fill" md="push-pin" size={15} color={isPinned ? p.hld : p.mutedText} />
              </Pressable>
            </View>
            <Text
              style={{
                fontSize: 14.5,
                fontWeight: '700',
                color: p.text,
                textDecorationLine: isDone ? 'line-through' : 'none',
              }}
            >
              {item.title}
            </Text>
            <Text style={{ fontSize: 12, color: p.secondaryText, lineHeight: 17 }}>
              {item.summary}
            </Text>

            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 6 }}>
              <Pressable
                onPress={() => openExternalUrl(item.primaryUrl)}
                style={[styles.linkBtn, { backgroundColor: p.hld }]}
              >
                <Text style={{ fontSize: 11.5, fontWeight: '700', color: '#FFFFFF' }}>
                  Hello Interview
                </Text>
                <AppIcon sf="arrow.up.right" md="open-in-new" size={12} color="#FFFFFF" />
              </Pressable>
              <Pressable
                onPress={() => setExpandedHldId(expanded ? null : item.id)}
                style={[
                  styles.linkBtn,
                  {
                    backgroundColor: drillDone > 0 ? p.hldBg : p.subtle,
                    borderWidth: 1,
                    borderColor: drillDone > 0 ? p.hldBorder : p.border,
                  },
                ]}
              >
                <Text style={{ fontSize: 11.5, fontWeight: '700', color: drillDone > 0 ? p.hld : p.text }}>
                  4-Step Drill ({drillDone}/4)
                </Text>
              </Pressable>
            </View>

            {expanded && (
              <View
                style={{
                  marginTop: 8,
                  padding: 10,
                  borderRadius: 12,
                  backgroundColor: p.subtle,
                  borderWidth: 1,
                  borderColor: p.border,
                  gap: 6,
                }}
              >
                {DRILL_STEPS.map((label, idx) => {
                  const checked = Boolean(checklist[idx]);
                  return (
                    <Pressable
                      key={label}
                      onPress={() => toggleHLDDrillStep(item.id, idx)}
                      style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 3 }}
                    >
                      <AppIcon
                        sf={checked ? 'checkmark.square.fill' : 'square'}
                        md={checked ? 'check-box' : 'check-box-outline-blank'}
                        size={18}
                        color={checked ? p.success : p.mutedText}
                      />
                      <Text style={{ fontSize: 12.5, fontWeight: '600', color: p.text }}>
                        {label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            )}
          </View>
        </View>
      </View>
    );
  };

  if (mode === 'lld') {
    return (
      <FlatList
        style={{ flex: 1, backgroundColor: p.canvas }}
        data={filteredLld}
        keyExtractor={(item) => item.id}
        renderItem={renderLLDItem}
        ListHeaderComponent={headerNode}
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
        contentContainerStyle={{
          paddingTop: insets.top + 14,
          paddingBottom: insets.bottom + 96,
          paddingHorizontal: 16,
        }}
      />
    );
  }

  return (
    <FlatList
      style={{ flex: 1, backgroundColor: p.canvas }}
      data={filteredHld}
      keyExtractor={(item) => item.id}
      renderItem={renderHLDItem}
      ListHeaderComponent={headerNode}
      contentInsetAdjustmentBehavior="automatic"
      keyboardShouldPersistTaps="handled"
      ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
      contentContainerStyle={{
        paddingTop: insets.top + 14,
        paddingBottom: insets.bottom + 96,
        paddingHorizontal: 16,
      }}
    />
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 18,
    borderCurve: 'continuous',
    borderWidth: 1,
    padding: 16,
    gap: 10,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  monoNum: {
    fontVariant: ['tabular-nums'],
  },
  segmented: {
    flexDirection: 'row',
    borderRadius: 12,
    borderWidth: 1,
    padding: 3,
    gap: 4,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 9,
    alignItems: 'center',
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 9,
    borderWidth: 1,
  },
  input: {
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13.5,
  },
  itemCard: {
    borderRadius: 16,
    borderCurve: 'continuous',
    borderWidth: 1,
    padding: 14,
  },
  linkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 9,
  },
});
