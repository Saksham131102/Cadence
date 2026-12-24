import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { SymbolView, type SFSymbol } from 'expo-symbols';
import React from 'react';

type MaterialIconName = React.ComponentProps<typeof MaterialIcons>['name'];

interface AppIconProps {
  sf: SFSymbol;
  md: MaterialIconName;
  size?: number;
  color: string;
}

/**
 * Renders native SF Symbols on iOS and Material Icons on Android/Web
 * so every icon looks native on both platforms.
 */
export function AppIcon({ sf, md, size = 20, color }: AppIconProps) {
  if (process.env.EXPO_OS === 'ios') {
    return (
      <SymbolView
        name={sf}
        tintColor={color}
        resizeMode="scaleAspectFit"
        style={{ width: size, height: size }}
      />
    );
  }
  return <MaterialIcons name={md} size={size} color={color} />;
}
