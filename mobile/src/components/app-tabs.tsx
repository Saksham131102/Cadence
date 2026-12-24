import { NativeTabs } from 'expo-router/native-tabs';
import React from 'react';
import { usePalette } from '@/theme/colors';

export default function AppTabs() {
  const p = usePalette();

  return (
    <NativeTabs
      backgroundColor={p.surface}
      indicatorColor={p.fitnessBg}
      tintColor={p.fitness}
      labelStyle={{
        default: { color: p.mutedText },
        selected: { color: p.fitness },
      }}
    >
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Icon sf="safari.fill" md="today" />
        <NativeTabs.Trigger.Label>Today</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="fitness">
        <NativeTabs.Trigger.Icon sf="dumbbell.fill" md="fitness_center" />
        <NativeTabs.Trigger.Label>Fitness</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="dsa">
        <NativeTabs.Trigger.Icon sf="chevron.left.forwardslash.chevron.right" md="code" />
        <NativeTabs.Trigger.Label>DSA</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="design">
        <NativeTabs.Trigger.Icon sf="square.stack.3d.up.fill" md="hub" />
        <NativeTabs.Trigger.Label>Design</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="profile">
        <NativeTabs.Trigger.Icon sf="person.crop.circle.fill" md="account_circle" />
        <NativeTabs.Trigger.Label>Sync</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
