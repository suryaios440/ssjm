import { KeyboardAvoidingView, Platform, SafeAreaView, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import type { ReactNode } from 'react';

import { Colors, Radius, Spacing, Typography } from '@/theme';
import { APP_NAME } from '@/constants/app';
import { shadows } from '@/theme/shadows';

function LedgerMark() {
  return <View style={styles.mark} accessibilityElementsHidden>
    <View style={styles.book}>
      <View style={styles.bookLine} /><View style={styles.bookLine} /><View style={styles.bookLineShort} />
    </View>
    <View style={styles.bookSpine} />
  </View>;
}

export function OnboardingScreen({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  const { width } = useWindowDimensions();
  const wide = width >= 760;
  return <SafeAreaView style={styles.safe}>
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView style={styles.scroll} contentContainerStyle={[styles.content, wide && styles.contentWide]} keyboardShouldPersistTaps="handled">
        <View style={[styles.panel, wide && styles.panelWide]}>
          <View style={styles.brand}>
            <LedgerMark />
            <Text style={styles.brandName}>{APP_NAME}</Text>
            <Text style={styles.brandTag}>Simple. Fast. Reliable.</Text>
          </View>
          <View style={styles.heading}>
            <Text style={styles.title}>{title}</Text>
            <Text style={styles.subtitle}>{subtitle}</Text>
          </View>
          <View style={styles.form}>{children}</View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  flex: { flex: 1 },
  scroll: { flex: 1 },
  content: { flexGrow: 1, justifyContent: 'center', padding: Spacing.md },
  contentWide: { paddingVertical: 28 },
  panel: { width: '100%', maxWidth: 600, alignSelf: 'center', padding: 24, borderRadius: Radius.lg, borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.surface, ...shadows.card },
  panelWide: { maxWidth: 760, paddingHorizontal: 40, paddingVertical: 32 },
  brand: { alignItems: 'center', marginBottom: 26 },
  mark: { width: 31, height: 28, marginBottom: 8, position: 'relative' },
  book: { flex: 1, borderWidth: 1.5, borderColor: Colors.accent, borderRadius: 3, padding: 4, gap: 3 },
  bookSpine: { position: 'absolute', left: 5, top: 1, bottom: 1, width: 1.5, backgroundColor: Colors.accent },
  bookLine: { height: 1.5, width: '76%', alignSelf: 'flex-end', backgroundColor: Colors.accent },
  bookLineShort: { height: 1.5, width: '56%', alignSelf: 'flex-end', backgroundColor: Colors.accent },
  brandName: { color: Colors.text, fontSize: 18, lineHeight: 24, fontWeight: '700', letterSpacing: -0.35 },
  brandTag: { color: Colors.textSecondary, fontSize: 13, marginTop: 2 },
  heading: { alignItems: 'center', marginBottom: 24 },
  title: { color: Colors.text, fontSize: 25, lineHeight: 32, fontWeight: '700', textAlign: 'center', letterSpacing: -0.5 },
  subtitle: { color: Colors.textSecondary, fontSize: Typography.sizeMd, lineHeight: 23, marginTop: 4, textAlign: 'center' },
  form: { gap: Spacing.md },
});
