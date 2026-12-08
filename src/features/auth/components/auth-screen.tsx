import { Animated, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import type { ReactNode } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useEffect, useState } from 'react';

import { Colors, Radius, Spacing } from '@/theme';
import { APP_NAME } from '@/constants/app';
import { shadows } from '@/theme/shadows';

function LedgerMark({ large = false }: { large?: boolean }) {
  return (
    <View style={[styles.mark, large && styles.markLarge]} accessibilityElementsHidden>
      <View style={[styles.page, styles.leftPage]} />
      <View style={[styles.page, styles.rightPage]}>
        <View style={styles.pageLine} /><View style={styles.pageLine} /><View style={styles.pageLineShort} />
      </View>
      <View style={styles.bookSpine} />
    </View>
  );
}

function Brand({ centered = false }: { centered?: boolean }) {
  return (
    <View style={[styles.brand, centered && styles.brandCentered]}>
      <LedgerMark />
      <View>
        <Text style={styles.brandName}>{APP_NAME}</Text>
        <Text style={styles.brandTag}>Simple. Fast. Reliable.</Text>
      </View>
    </View>
  );
}

function LedgerIllustration() {
  return (
    <View style={styles.illustration} accessibilityElementsHidden>
      <View style={styles.illustrationHalo} />
      <View style={styles.scaleTop} />
      <View style={styles.scaleStem} />
      <View style={styles.scaleBeam} />
      <View style={[styles.scaleThread, styles.threadLeft]} />
      <View style={[styles.scaleThread, styles.threadRight]} />
      <View style={[styles.scalePan, styles.panLeft]} />
      <View style={[styles.scalePan, styles.panRight]} />
      <View style={styles.scaleBase} />
      <View style={styles.ledgerBook}>
        <View style={styles.bookLine} /><View style={styles.bookLine} /><View style={styles.bookLineShort} />
      </View>
      <View style={styles.coin}><Text style={styles.coinMark}>S</Text></View>
      <View style={styles.coinSmall} />
    </View>
  );
}

export function AuthScreen({ title, subtitle, children, footer }: { title: string; subtitle?: string; children: ReactNode; footer?: ReactNode }) {
  const { width } = useWindowDimensions();
  const isWide = width >= 920;
  const [opacity] = useState(() => new Animated.Value(0));
  const [rise] = useState(() => new Animated.Value(10));

  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, { toValue: 1, duration: 260, useNativeDriver: true }),
      Animated.timing(rise, { toValue: 0, duration: 300, useNativeDriver: true }),
    ]).start();
  }, [opacity, rise]);

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView style={styles.outerScroll} contentContainerStyle={styles.outerScrollContent} keyboardShouldPersistTaps="handled">
        <View style={[styles.shell, isWide && styles.shellWide]}>
          {isWide ? (
            <View style={styles.hero}>
              <Brand />
              <View style={styles.heroCopy}>
                <Text style={styles.heroEyebrow}>MADE FOR YOUR BUSINESS</Text>
                <Text style={styles.heroTitle}>Every entry.{ '\n' }In good hands.</Text>
                <Text style={styles.heroSubtitle}>A simpler way to keep your trading ledger clear, organized, and always within reach.</Text>
              </View>
              <LedgerIllustration />
              <Text style={styles.heroTagline}>Simple. Accurate. Trusted.</Text>
              <View style={styles.heroDecor} />
            </View>
          ) : null}
          <View style={[styles.formSide, isWide && styles.formSideWide]}>
            <Animated.View style={[styles.panel, isWide && styles.panelWide, { opacity, transform: [{ translateY: rise }] }]}>
              <Brand centered />
              <View style={styles.heading}>
                <Text style={styles.title}>{title}</Text>
                {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
              </View>
              <View style={styles.form}>{children}</View>
              {footer ? <View style={styles.footer}>{footer}</View> : null}
              <View style={styles.secureNote}>
                <Text style={styles.secureIcon}>⌑</Text>
                <Text style={styles.secureText}>Your information is encrypted and secure</Text>
              </View>
            </Animated.View>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  outerScroll: { flex: 1 },
  outerScrollContent: { flexGrow: 1 },
  shell: { flexGrow: 1, backgroundColor: Colors.background },
  shellWide: { minHeight: '100%', flexDirection: 'row', padding: 24, gap: 24 },
  formSide: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 24, paddingVertical: 30 },
  formSideWide: { flex: 1, paddingHorizontal: 20, paddingVertical: 20 },
  hero: { flex: 0.7, minWidth: 320, maxWidth: '38%', position: 'relative', overflow: 'hidden', borderRadius: 24, backgroundColor: Colors.heroSurface, paddingHorizontal: 48, paddingVertical: 40, justifyContent: 'space-between' },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  brandCentered: { flexDirection: 'column', gap: 9, alignSelf: 'center', alignItems: 'center', marginBottom: 34 },
  brandName: { color: Colors.text, fontSize: 18, fontWeight: '700', letterSpacing: -0.4 },
  brandTag: { marginTop: 2, color: Colors.textSecondary, fontSize: 12 },
  mark: { width: 34, height: 32, flexDirection: 'row', position: 'relative' },
  markLarge: { width: 42, height: 38 },
  page: { flex: 1, height: 26, marginTop: 3, borderColor: Colors.accent, borderWidth: 2, backgroundColor: Colors.overlayWhite42 },
  leftPage: { borderTopLeftRadius: 8, borderBottomLeftRadius: 5, borderRightWidth: 0, transform: [{ skewY: '-7deg' }] },
  rightPage: { borderTopRightRadius: 8, borderBottomRightRadius: 5, paddingHorizontal: 4, paddingTop: 6, gap: 3, transform: [{ skewY: '7deg' }] },
  pageLine: { height: 1, width: '90%', backgroundColor: Colors.accent, opacity: 0.7 },
  pageLineShort: { height: 1, width: '60%', backgroundColor: Colors.accent, opacity: 0.7 },
  bookSpine: { position: 'absolute', left: '50%', top: 4, bottom: 1, width: 2, backgroundColor: Colors.accent },
  heroCopy: { zIndex: 1, maxWidth: 460 },
  heroEyebrow: { color: Colors.accent, fontSize: 11, fontWeight: '700', letterSpacing: 1.7, marginBottom: 18 },
  heroTitle: { color: Colors.text, fontSize: 48, lineHeight: 56, fontWeight: '600', letterSpacing: -1.7 },
  heroSubtitle: { maxWidth: 390, color: Colors.textSecondary, fontSize: 16, lineHeight: 25, marginTop: 18 },
  heroTagline: { color: Colors.text, fontSize: 14, fontWeight: '600', letterSpacing: 0.3, zIndex: 1 },
  heroDecor: { position: 'absolute', width: 420, height: 420, borderRadius: 210, borderWidth: 1, borderColor: Colors.overlayBronze12, right: -190, bottom: -180 },
  illustration: { width: '100%', height: 240, maxWidth: 420, alignSelf: 'center', position: 'relative', justifyContent: 'center', alignItems: 'center' },
  illustrationHalo: { position: 'absolute', width: 225, height: 225, borderRadius: 120, backgroundColor: Colors.overlayWhite48, borderWidth: 1, borderColor: Colors.overlayBronze13 },
  scaleTop: { position: 'absolute', top: 32, width: 11, height: 11, borderRadius: 6, backgroundColor: Colors.accent },
  scaleStem: { position: 'absolute', top: 42, width: 3, height: 130, backgroundColor: Colors.accent, opacity: 0.82 },
  scaleBeam: { position: 'absolute', top: 60, width: 190, height: 3, borderRadius: 2, backgroundColor: Colors.accent, opacity: 0.82 },
  scaleThread: { position: 'absolute', top: 61, height: 63, width: 1, backgroundColor: Colors.accent, opacity: 0.7 },
  threadLeft: { left: '27%', transform: [{ rotate: '10deg' }] },
  threadRight: { right: '27%', transform: [{ rotate: '-10deg' }] },
  scalePan: { position: 'absolute', top: 118, width: 66, height: 17, borderBottomWidth: 2, borderBottomColor: Colors.accent, borderBottomLeftRadius: 36, borderBottomRightRadius: 36 },
  panLeft: { left: '17%' }, panRight: { right: '17%' },
  scaleBase: { position: 'absolute', bottom: 26, height: 3, width: 94, borderRadius: 3, backgroundColor: Colors.accent, opacity: 0.72 },
  ledgerBook: { position: 'absolute', right: '16%', bottom: 36, width: 46, height: 56, borderWidth: 1.5, borderColor: Colors.accent, borderRadius: 5, backgroundColor: Colors.ledgerSurface, padding: 8, gap: 5, transform: [{ rotate: '9deg' }] },
  bookLine: { height: 1, width: '100%', backgroundColor: Colors.accent, opacity: 0.6 },
  bookLineShort: { height: 1, width: '65%', backgroundColor: Colors.accent, opacity: 0.6 },
  coin: { position: 'absolute', left: '20%', bottom: 39, width: 38, height: 38, borderRadius: 19, borderWidth: 1, borderColor: Colors.accent, backgroundColor: Colors.coinSurface, alignItems: 'center', justifyContent: 'center' },
  coinMark: { color: Colors.coinText, fontSize: 17, fontWeight: '700' },
  coinSmall: { position: 'absolute', left: '31%', bottom: 36, width: 19, height: 19, borderRadius: 10, borderWidth: 1, borderColor: Colors.overlayBronze70, backgroundColor: Colors.coinSmallSurface },
  panel: { width: '100%', maxWidth: 440, alignSelf: 'center', padding: 26, borderRadius: Radius.lg, backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border, ...shadows.card },
  panelWide: { maxWidth: 600, padding: 38, borderRadius: 22 },
  heading: { alignItems: 'center', marginBottom: 26 },
  title: { color: Colors.text, fontSize: 27, lineHeight: 34, fontWeight: '700', letterSpacing: -0.65, textAlign: 'center' },
  subtitle: { color: Colors.textSecondary, fontSize: 15, lineHeight: 23, marginTop: 6, textAlign: 'center' },
  form: { gap: 16 },
  footer: { alignItems: 'center', gap: Spacing.md, marginTop: 22 },
  secureNote: { marginTop: 22, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 7 },
  secureIcon: { color: Colors.accent, fontSize: 15, fontWeight: '700' },
  secureText: { color: Colors.textSecondary, fontSize: 12 },
});
