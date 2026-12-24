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
import { NEETCODE_250 } from '@/data/neetcode250';
import { usePalette } from '@/theme/colors';
import type { DSAProblem } from '@/types/planner';
import { getDailyDSAProblem } from '@/utils/dateAndPacing';
import { openExternalUrl } from '@/utils/mobile-api';

export function DSAScreen() {
  const p = usePalette();
  const insets = useSafeAreaInsets();
  const { state, selectedDate, setDSAStatus, setDailyOverride } = usePlanner();

  const [search, setSearch] = useState('');
  const [difficulty, setDifficulty] = useState<'All' | 'Easy' | 'Medium' | 'Hard'>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | 'todo' | 'done' | 'revisit'>('All');

  const daily = getDailyDSAProblem(state, selectedDate);

  const stats = useMemo(() => {
    let done = 0;
    for (const item of NEETCODE_250) {
      if (state.dsaProgress[item.id]?.status === 'done') done++;
    }
    return {
      done,
      total: NEETCODE_250.length,
      pct: Math.round((done / NEETCODE_250.length) * 100),
    };
  }, [state.dsaProgress]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return NEETCODE_250.filter((item) => {
      if (difficulty !== 'All' && item.difficulty !== difficulty) return false;
      const st = state.dsaProgress[item.id]?.status ?? 'todo';
      if (statusFilter !== 'All' && st !== statusFilter) return false;
      if (q && !item.title.toLowerCase().includes(q) && !item.category.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [search, difficulty, statusFilter, state.dsaProgress]);

  const diffColor = (d: DSAProblem['difficulty']) =>
    d === 'Easy' ? p.success : d === 'Medium' ? p.dsa : p.hld;

  const renderHeader = () => (
    <View style={{ gap: 12, marginBottom: 12 }}>
      <View style={[styles.card, { backgroundColor: p.surface, borderColor: p.border }]}>
        <View style={styles.rowBetween}>
          <View>
            <Text style={{ fontSize: 11, fontWeight: '800', color: p.dsa, letterSpacing: 0.6 }}>
              NEETCODE 250 • 1 / DAY
            </Text>
            <Text style={[styles.screenTitle, { color: p.text }]}>DSA Mastery Bank</Text>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={[styles.monoNum, { fontSize: 20, fontWeight: '800', color: p.dsa }]}>
              {stats.done}/{stats.total}
            </Text>
            <Text style={[styles.monoNum, { fontSize: 11, color: p.mutedText }]}>
              {stats.pct}% solved
            </Text>
          </View>
        </View>

        <View style={[styles.barTrack, { backgroundColor: p.subtle }]}>
          <View style={[styles.barFill, { width: `${stats.pct}%`, backgroundColor: p.dsa }]} />
        </View>

        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Search 250 problems or pattern (e.g. LRU Cache, Trees)..."
          placeholderTextColor={p.mutedText}
          style={[styles.input, { backgroundColor: p.subtle, borderColor: p.border, color: p.text }]}
        />

        {/* Difficulty Chips */}
        <View style={styles.chipRow}>
          {(['All', 'Easy', 'Medium', 'Hard'] as const).map((d) => {
            const active = difficulty === d;
            return (
              <Pressable
                key={d}
                onPress={() => setDifficulty(d)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: active ? p.dsa : p.subtle,
                    borderColor: active ? p.dsa : p.border,
                  },
                ]}
              >
                <Text style={{ fontSize: 11.5, fontWeight: '700', color: active ? '#FFFFFF' : p.secondaryText }}>
                  {d}
                </Text>
              </Pressable>
            );
          })}
          {(['todo', 'done', 'revisit'] as const).map((s) => {
            const active = statusFilter === s;
            return (
              <Pressable
                key={s}
                onPress={() => setStatusFilter(active ? 'All' : s)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: active ? p.brandDark : p.subtle,
                    borderColor: active ? p.brandDark : p.border,
                  },
                ]}
              >
                <Text style={{ fontSize: 11.5, fontWeight: '700', color: active ? '#FFFFFF' : p.secondaryText }}>
                  {s === 'todo' ? 'To Do' : s === 'done' ? 'Solved' : 'Revisit'}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );

  const renderItem = ({ item }: { item: DSAProblem }) => {
    const st = state.dsaProgress[item.id]?.status ?? 'todo';
    const isDone = st === 'done';
    const isRevisit = st === 'revisit';
    const isToday = daily.problem.id === item.id;

    return (
      <View
        style={[
          styles.rowCard,
          {
            backgroundColor: isDone ? p.successBg : p.surface,
            borderColor: isDone ? p.success : p.border,
          },
        ]}
      >
        <Pressable
          onPress={() => setDSAStatus(item.id, isDone ? 'todo' : 'done', selectedDate)}
          hitSlop={8}
        >
          <AppIcon
            sf={isDone ? 'checkmark.circle.fill' : 'circle'}
            md={isDone ? 'check-circle' : 'radio-button-unchecked'}
            size={22}
            color={isDone ? p.success : p.mutedText}
          />
        </Pressable>

        <Pressable
          onPress={() => openExternalUrl(item.leetcodeUrl)}
          style={{ flex: 1, gap: 2 }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Text style={[styles.monoNum, { fontSize: 11, color: p.mutedText }]}>#{item.order}</Text>
            <Text style={{ fontSize: 11, fontWeight: '700', color: diffColor(item.difficulty) }}>
              {item.difficulty}
            </Text>
            <Text style={{ fontSize: 11, color: p.mutedText }} numberOfLines={1}>
              • {item.category}
            </Text>
            {isToday && (
              <Text style={{ fontSize: 10, fontWeight: '800', color: p.dsa }}>TODAY</Text>
            )}
          </View>
          <Text
            style={{
              fontSize: 14,
              fontWeight: '600',
              color: p.text,
              textDecorationLine: isDone ? 'line-through' : 'none',
            }}
          >
            {item.title}
          </Text>
        </Pressable>

        <Pressable
          onPress={() => setDSAStatus(item.id, isRevisit ? 'todo' : 'revisit', selectedDate)}
          hitSlop={6}
          style={[
            styles.miniBtn,
            {
              backgroundColor: isRevisit ? p.lld : p.subtle,
              borderColor: isRevisit ? p.lld : p.border,
            },
          ]}
        >
          <AppIcon
            sf={isRevisit ? 'bookmark.fill' : 'bookmark'}
            md={isRevisit ? 'bookmark' : 'bookmark-border'}
            size={15}
            color={isRevisit ? '#FFFFFF' : p.mutedText}
          />
        </Pressable>

        <Pressable
          onPress={() => setDailyOverride(selectedDate, 'dsa', item.id)}
          hitSlop={6}
          style={[
            styles.miniBtn,
            {
              backgroundColor: isToday ? p.dsa : p.subtle,
              borderColor: isToday ? p.dsa : p.border,
            },
          ]}
        >
          <AppIcon sf="pin.fill" md="push-pin" size={15} color={isToday ? '#FFFFFF' : p.mutedText} />
        </Pressable>
      </View>
    );
  };

  return (
    <FlatList
      style={{ flex: 1, backgroundColor: p.canvas }}
      data={filtered}
      keyExtractor={(item) => String(item.id)}
      renderItem={renderItem}
      ListHeaderComponent={renderHeader}
      contentInsetAdjustmentBehavior="automatic"
      keyboardShouldPersistTaps="handled"
      ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
      ListEmptyComponent={
        <View style={[styles.card, { backgroundColor: p.surface, borderColor: p.border, alignItems: 'center' }]}>
          <Text style={{ fontSize: 13, color: p.mutedText }}>No problems match your filter.</Text>
        </View>
      }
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
  screenTitle: {
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -0.4,
    marginTop: 2,
  },
  monoNum: {
    fontVariant: ['tabular-nums'],
  },
  barTrack: {
    height: 8,
    borderRadius: 999,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: 999,
  },
  input: {
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13.5,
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
  rowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 13,
    borderRadius: 14,
    borderCurve: 'continuous',
    borderWidth: 1,
  },
  miniBtn: {
    width: 32,
    height: 32,
    borderRadius: 9,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
