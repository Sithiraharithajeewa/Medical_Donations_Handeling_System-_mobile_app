import type { ReactNode } from 'react';
import {
  ImageBackground,
  type ImageSourcePropType,
  StyleSheet,
  View,
} from 'react-native';

type ScreenBackgroundProps = {
  source: ImageSourcePropType;
  children: ReactNode;
  resizeMode?: 'cover' | 'contain' | 'stretch' | 'repeat' | 'center';
};

export default function ScreenBackground({
  source,
  children,
  resizeMode = 'cover',
}: ScreenBackgroundProps) {
  return (
    <View style={styles.root}>
      <ImageBackground source={source} resizeMode={resizeMode} style={styles.background}>
        <View style={styles.content}>{children}</View>
      </ImageBackground>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  background: {
    flex: 1,
  },
  content: {
    flex: 1,
  },
});
