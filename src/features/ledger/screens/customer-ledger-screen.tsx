import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppHeader } from '@/components/layout/app-header';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { DesktopSidebar, DesktopTopBar, MobileBottomNavigation } from '@/components/shared';
import { APP_NAME } from '@/constants/app';
import { ROUTES } from '@/constants/routes';
import { useAuth } from '@/features/auth/auth-provider';
import { CustomerSelector } from '@/features/customers/components/customer-selector';
import { getCustomerById, listCustomers } from '@/features/customers/services/customer-service';
import type { Customer } from '@/features/customers/types';
import { createSampleLedger } from '@/features/ledger/data/sample-ledger';
import { getCustomerLedger } from '@/features/ledger/services/ledger-service';
import type { LedgerBalance, LedgerData, LedgerDay, LedgerTransaction, LedgerTransactionType } from '@/features/ledger/types';
import { groupLedgerDays } from '@/features/ledger/utils/ledger-grouping';
import { Colors, Radius, Spacing, Typography } from '@/theme';
import { toLocalDateKey } from '@/utils/dates';

type DateRange = { from: Date; to: Date };

const typeLabels: Record<LedgerTransactionType, string> = {
  NEW_SALE: 'New Sale',
  OLD_SALE: 'Old Sale',
  RATE_CUT: 'Rate Cut',
  CASH_PAID_RECEIVED: 'Cash Paid / Received',
  CASH_GIVEN: 'Cash Given',
  BALANCE_ADJUSTMENT: 'Balance Adjustment',
  UNKNOWN: 'Transaction',
};
type LedgerGlyphKind = 'sale' | 'rate' | 'cash' | 'balance' | 'unknown';

function LedgerGlyph({ kind, color, size = 22 }: { kind: LedgerGlyphKind; color: string; size?: number }) {
  const stroke = { backgroundColor: color };
  const outline = { borderColor: color };
  return <View accessible={false} style={[styles.glyphCanvas, { width: size, height: size }]}>
    {kind === 'sale' ? <>
      <View style={[styles.cartHandle, stroke]} />
      <View style={[styles.cartBasket, outline]} />
      <View style={[styles.cartWheel, outline]} />
      <View style={[styles.cartWheelRight, outline]} />
    </> : null}
    {kind === 'rate' ? <>
      <View style={[styles.trendLineOne, stroke]} />
      <View style={[styles.trendLineTwo, stroke]} />
      <View style={[styles.trendArrowOne, stroke]} />
      <View style={[styles.trendArrowTwo, stroke]} />
    </> : null}
    {kind === 'cash' ? <>
      <View style={[styles.coinBack, outline]} />
      <View style={[styles.coinMiddle, outline]} />
      <View style={[styles.coinFront, outline]} />
    </> : null}
    {kind === 'balance' ? <>
      <View style={[styles.scaleTop, stroke]} />
      <View style={[styles.scalePost, stroke]} />
      <View style={[styles.scaleBase, stroke]} />
      <View style={[styles.scaleArm, stroke]} />
      <View style={[styles.scaleLeftCord, stroke]} />
      <View style={[styles.scaleRightCord, stroke]} />
      <View style={[styles.scaleLeftPan, outline]} />
      <View style={[styles.scaleRightPan, outline]} />
    </> : null}
    {kind === 'unknown' ? <View style={[styles.unknownGlyph, stroke]} /> : null}
  </View>;
}

function parseIsoDate(value: unknown): Date | null {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day ? date : null;
}

function parseDateInput(value: string): Date | null {
  const match = /^(\d{2})-(\d{2})-(\d{4})$/.exec(value.trim());
  if (!match) return null;
  return parseIsoDate(`${match[3]}-${match[2]}-${match[1]}`);
}

function formatDateInput(date: Date) {
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  return `${day}-${month}-${date.getFullYear()}`;
}

function formatGroupDate(dateKey: string) {
  const date = parseIsoDate(dateKey);
  if (!date) return dateKey;
  return new Intl.DateTimeFormat('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }).format(date).toUpperCase();
}

function formatWeight(value: number) {
  return `${Math.abs(value).toFixed(3)} KG`;
}

function formatMoney(paise: number) {
  return `\u20B9${new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Math.abs(paise) / 100)}`;
}

function signedEffect(value: number, format: (value: number) => string) {
  return `${value > 0 ? '+' : value < 0 ? '\u2212' : ''}${format(value)}`;
}

function effectColor(value: number | null) {
  return value === null || value === 0 ? Colors.text : value > 0 ? Colors.positive : Colors.negative;
}

function MobileLedgerHeader() {
  return <View style={styles.mobileHeader}>
    <Text style={styles.mobileBrandIcon} accessibilityElementsHidden>{'\u25A4'}</Text>
    <AppHeader title={APP_NAME} style={styles.mobileBrand} accessory={<View style={styles.mobileAccessories}>
      <Text accessibilityLabel="Notifications" style={styles.mobileBell}>{'\u25C9'}</Text>
      <View style={styles.mobileAvatar}><Text style={styles.mobileAvatarText}>SL</Text></View>
    </View>} />
  </View>;
}

function DateField({ label, value, onChangeText, focused, onFocus, onBlur }: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  focused: boolean;
  onFocus: () => void;
  onBlur: () => void;
}) {
  const [calendarVisible, setCalendarVisible] = useState(false);
  const selectedDate = parseDateInput(value) ?? new Date();
  return <View style={styles.dateFieldWrap}>
    <Text style={styles.dateLabel}>{label}</Text>
    <View style={[styles.dateField, focused && styles.focusedField]}>
      <Pressable accessibilityRole="button" accessibilityLabel={`Choose ${label.toLowerCase()}`} onPress={() => setCalendarVisible(true)} style={styles.calendarButton}>
        <Text style={styles.calendarIcon} accessibilityElementsHidden>{'\u25A6'}</Text>
      </Pressable>
      <TextInput accessibilityLabel={label} keyboardType="numbers-and-punctuation" value={value} onChangeText={(text) => onChangeText(text.replace(/[^\d-]/g, '').slice(0, 10))} onFocus={onFocus} onBlur={onBlur} placeholder="DD-MM-YYYY" placeholderTextColor={Colors.textMuted} style={styles.dateInput} maxLength={10} returnKeyType="done" />
    </View>
    {calendarVisible ? <CalendarPicker selectedDate={selectedDate} onClose={() => setCalendarVisible(false)} onSelect={(date) => { onChangeText(formatDateInput(date)); setCalendarVisible(false); }} /> : null}
  </View>;
}

function CalendarPicker({ selectedDate, onClose, onSelect }: { selectedDate: Date; onClose: () => void; onSelect: (date: Date) => void }) {
  const [month, setMonth] = useState(() => new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1));
  const monthName = new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric' }).format(month);
  const firstWeekday = new Date(month.getFullYear(), month.getMonth(), 1).getDay();
  const numberOfDays = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const dayCells = [...Array(firstWeekday).fill(null), ...Array.from({ length: numberOfDays }, (_, index) => index + 1)];
  while (dayCells.length % 7 !== 0) dayCells.push(null);

  function moveMonth(amount: number) {
    setMonth((current) => new Date(current.getFullYear(), current.getMonth() + amount, 1));
  }

  return <Modal transparent animationType="fade" onRequestClose={onClose}>
    <Pressable style={styles.calendarBackdrop} onPress={onClose}>
      <Pressable style={styles.calendarCard} onPress={(event) => event.stopPropagation()}>
        <View style={styles.calendarHeading}>
          <Pressable accessibilityRole="button" accessibilityLabel="Previous month" onPress={() => moveMonth(-1)} style={styles.monthArrow}><Text style={styles.monthArrowText}>{'\u2039'}</Text></Pressable>
          <Text style={styles.monthTitle}>{monthName}</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Next month" onPress={() => moveMonth(1)} style={styles.monthArrow}><Text style={styles.monthArrowText}>{'\u203A'}</Text></Pressable>
        </View>
        <View style={styles.calendarGrid}>
          {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((day, index) => <Text key={`${day}${index}`} style={styles.weekday}>{day}</Text>)}
          {dayCells.map((day, index) => {
            if (day === null) return <View key={`blank-${index}`} style={styles.calendarDay} />;
            const selected = selectedDate.getFullYear() === month.getFullYear() && selectedDate.getMonth() === month.getMonth() && selectedDate.getDate() === day;
            return <Pressable key={day} accessibilityRole="button" accessibilityLabel={`${day} ${monthName}`} accessibilityState={{ selected }} onPress={() => onSelect(new Date(month.getFullYear(), month.getMonth(), day))} style={[styles.calendarDay, selected && styles.calendarDaySelected]}>
              <Text style={[styles.calendarDayText, selected && styles.calendarDaySelectedText]}>{day}</Text>
            </Pressable>;
          })}
        </View>
        <Pressable accessibilityRole="button" onPress={onClose} style={styles.calendarCancel}><Text style={styles.calendarCancelText}>Cancel</Text></Pressable>
      </Pressable>
    </Pressable>
  </Modal>;
}

function BalancePanel({ title, balance, compact = false }: { title: string; balance: LedgerBalance | null; compact?: boolean }) {
  return <View style={[styles.balancePanel, compact && styles.balancePanelCompact]}>
    <View style={styles.balanceHeading}><LedgerGlyph kind="balance" color={Colors.copperDark} size={20} /><Text style={styles.balanceTitle}>{title}</Text></View>
    <View style={styles.balanceValues}>
      <View style={styles.balanceCell}><Text style={styles.balanceLabel}>WEIGHT</Text><Text style={styles.balanceValue}>{balance ? `${balance.weight.toFixed(3)} KG` : '\u2014'}</Text></View>
      <View style={styles.balanceDivider} />
      <View style={styles.balanceCell}><Text style={styles.balanceLabel}>CASH</Text><Text style={styles.balanceValue}>{balance ? formatMoney(balance.cashPaise) : '\u2014'}</Text></View>
    </View>
  </View>;
}

function EffectSummary({ weight, cash, compact = false }: { weight: number | null; cash: number | null; compact?: boolean }) {
  const showWeight = weight !== null && weight !== 0;
  const showCash = cash !== null && cash !== 0;
  if (!showWeight && !showCash) return compact ? <Text style={styles.effectUnavailable}>Effects pending</Text> : null;
  return <View style={[styles.effectSummary, compact && styles.effectSummaryCompact]}>
    {showWeight ? <Text style={[styles.effectText, { color: effectColor(weight) }]}>{signedEffect(weight!, formatWeight)}</Text> : null}
    {showCash ? <Text style={[styles.effectText, { color: effectColor(cash) }]}>{signedEffect(cash!, formatMoney)}</Text> : null}
  </View>;
}

function TransactionCard({ transaction, expanded, onToggle }: { transaction: LedgerTransaction; expanded: boolean; onToggle: () => void }) {
  const time = new Intl.DateTimeFormat('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true }).format(transaction.transactionDate);
  const totalGross = transaction.saleItems.length && transaction.saleItems.every((item) => item.grossWeight !== null)
    ? transaction.saleItems.reduce((sum, item) => sum + (item.grossWeight ?? 0), 0)
    : null;
  const totalNet = transaction.saleItems.length && transaction.saleItems.every((item) => item.netWeight !== null)
    ? transaction.saleItems.reduce((sum, item) => sum + (item.netWeight ?? 0), 0)
    : null;
  const glyphKind: LedgerGlyphKind = transaction.type === 'NEW_SALE' || transaction.type === 'OLD_SALE'
    ? 'sale'
    : transaction.type === 'RATE_CUT'
      ? 'rate'
      : transaction.type === 'CASH_PAID_RECEIVED' || transaction.type === 'CASH_GIVEN'
        ? 'cash'
        : transaction.type === 'BALANCE_ADJUSTMENT'
          ? 'balance'
          : 'unknown';
  const glyphColor = transaction.type === 'NEW_SALE' ? Colors.positive
    : transaction.type === 'OLD_SALE' ? '#E24545'
      : transaction.type === 'RATE_CUT' ? Colors.copperDark
        : transaction.type === 'CASH_PAID_RECEIVED' || transaction.type === 'CASH_GIVEN' ? '#5956D6'
          : Colors.copperDark;
  const iconTone = transaction.type === 'NEW_SALE' ? styles.iconPositive
    : transaction.type === 'OLD_SALE' ? styles.iconNegative
      : transaction.type === 'RATE_CUT' ? styles.iconRate
        : transaction.type === 'CASH_PAID_RECEIVED' || transaction.type === 'CASH_GIVEN' ? styles.iconCash
          : styles.iconNeutral;
  return <View style={styles.transactionCard}>
    <Pressable accessibilityRole="button" accessibilityLabel={`${typeLabels[transaction.type]}, ${expanded ? 'collapse' : 'expand'} details`} accessibilityState={{ expanded }} onPress={onToggle} style={({ pressed }) => [styles.transactionRow, pressed && styles.pressed]}>
      <View style={[styles.transactionIcon, iconTone]}><LedgerGlyph kind={glyphKind} color={glyphColor} size={24} /></View>
      <View style={styles.transactionCopy}><Text numberOfLines={1} style={styles.transactionTitle}>{typeLabels[transaction.type]}</Text><Text style={styles.transactionTime}>{time}</Text></View>
      <EffectSummary weight={transaction.weightEffect} cash={transaction.cashEffect} compact />
      <Text style={styles.expandGlyph}>{expanded ? '\u2303' : '\u2304'}</Text>
    </Pressable>
    {expanded ? <View style={styles.transactionDetails}>
      {transaction.saleItems.map((item, index) => <View key={item.id} style={styles.saleItem}>
        <Text style={styles.saleItemTitle}>{item.description || `Item ${index + 1}`}</Text>
        <View style={styles.saleItemColumns}>
          <View style={styles.saleItemValue}><Text style={styles.detailLabel}>Gross Weight</Text><Text style={[styles.detailValue, styles.saleItemValueText]}>{item.grossWeight === null ? '\u2014' : formatWeight(item.grossWeight)}</Text></View>
          <View style={styles.saleItemValue}><Text style={styles.detailLabel}>Touch</Text><Text style={[styles.detailValue, styles.saleItemValueText]}>{item.touch === null ? '\u2014' : item.touch.toFixed(3)}</Text></View>
          <View style={styles.saleItemValue}><Text style={styles.detailLabel}>Net Weight</Text><Text style={[styles.detailValue, styles.saleItemValueText]}>{item.netWeight === null ? '\u2014' : formatWeight(item.netWeight)}</Text></View>
        </View>
      </View>)}
      {transaction.saleItems.length ? <View style={styles.saleTotals}>
        <Text style={styles.saleTotalText}>Total Gross {totalGross === null ? '\u2014' : formatWeight(totalGross)}</Text>
        <Text style={styles.saleTotalText}>Total Net {totalNet === null ? '\u2014' : formatWeight(totalNet)}</Text>
      </View> : null}
      {transaction.details ? Object.entries(transaction.details).map(([key, value]) => <View key={key} style={styles.detailLine}><Text style={styles.detailLabel}>{key.replace(/([A-Z])/g, ' $1').replace(/^./, (letter) => letter.toUpperCase())}</Text><Text style={styles.detailValue}>{String(value)}</Text></View>) : null}
      {!transaction.details && !transaction.saleItems.length ? <Text style={styles.detailPending}>Additional item details are not available for this transaction.</Text> : null}
      {transaction.weightEffect !== null || transaction.cashEffect !== null ? <View style={styles.detailEffect}><Text style={styles.detailEffectLabel}>Effect</Text><EffectSummary weight={transaction.weightEffect} cash={transaction.cashEffect} /></View> : null}
    </View> : null}
  </View>;
}

function DayGroup({ day, expanded, expandedTransactions, onToggle, onToggleTransaction }: {
  day: LedgerDay;
  expanded: boolean;
  expandedTransactions: Set<string>;
  onToggle: () => void;
  onToggleTransaction: (id: string) => void;
}) {
  return <View style={styles.dayGroup}>
    <Pressable accessibilityRole="button" accessibilityState={{ expanded }} onPress={onToggle} style={({ pressed }) => [styles.dayHeader, pressed && styles.pressed]}>
      <Text style={styles.dayChevron}>{expanded ? '\u2303' : '\u2304'}</Text>
      <Text style={styles.dayDate}>{formatGroupDate(day.date)}</Text>
      <Text style={styles.transactionCount}>({day.transactions.length} {day.transactions.length === 1 ? 'transaction' : 'transactions'})</Text>
      <View style={styles.dayEffects}><EffectSummary weight={day.weightEffect} cash={day.cashEffect} /></View>
    </Pressable>
    {expanded ? <View style={styles.dayBody}>
      {day.transactions.map((transaction) => <TransactionCard key={transaction.id} transaction={transaction} expanded={expandedTransactions.has(transaction.id)} onToggle={() => onToggleTransaction(transaction.id)} />)}
      <BalancePanel title="Daily Balance" balance={day.dailyBalance} compact />
    </View> : null}
  </View>;
}

export default function CustomerLedgerScreen() {
  const { customerId: routeCustomerId, fromDate: routeFrom, toDate: routeTo } = useLocalSearchParams<{ customerId?: string; fromDate?: string; toDate?: string }>();
  const router = useRouter();
  const { user, finishFirstCustomer } = useAuth();
  const { width } = useWindowDimensions();
  const desktop = width >= 1180;
  const initialCustomerId = useRef(typeof routeCustomerId === 'string' ? routeCustomerId : '');
  const [initialRange] = useState<DateRange>(() => {
    const today = new Date();
    return {
      from: parseIsoDate(routeFrom) ?? new Date(today.getFullYear(), today.getMonth(), 1),
      to: parseIsoDate(routeTo) ?? today,
    };
  });
  const [fromValue, setFromValue] = useState(formatDateInput(initialRange.from));
  const [toValue, setToValue] = useState(formatDateInput(initialRange.to));
  const [appliedRange, setAppliedRange] = useState<DateRange>(initialRange);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [pickerVisible, setPickerVisible] = useState(false);
  const [loadingCustomers, setLoadingCustomers] = useState(true);
  const [loadingLedger, setLoadingLedger] = useState(false);
  const [ledgerError, setLedgerError] = useState('');
  const [filterError, setFilterError] = useState('');
  const [ledger, setLedger] = useState<LedgerData | null>(null);
  const [samplePreview, setSamplePreview] = useState(false);
  const [sampleLoadWarning, setSampleLoadWarning] = useState(false);
  const [expandedDays, setExpandedDays] = useState<Set<string>>(new Set());
  const [expandedTransactions, setExpandedTransactions] = useState<Set<string>>(new Set());
  const [focusedDate, setFocusedDate] = useState<'from' | 'to' | null>(null);
  const accountName = user?.displayName?.trim() || user?.email?.split('@')[0] || 'Account';

  const loadLedger = useCallback(async (selectedCustomer: Customer, range: DateRange) => {
    setLoadingLedger(true);
    setLedgerError('');
    setSamplePreview(false);
    setSampleLoadWarning(false);
    try {
      const result = await getCustomerLedger({ businessId: selectedCustomer.businessId, customerId: selectedCustomer.id, fromDate: range.from, toDate: range.to });
      const hasOpeningBalance = result.openingBalance !== null && (result.openingBalance.weight !== 0 || result.openingBalance.cashPaise !== 0);
      const useSamplePreview = result.transactions.length === 0 && !hasOpeningBalance;
      const displayedLedger = useSamplePreview ? createSampleLedger(range.to, range.from) : result;
      setLedger(displayedLedger);
      setSamplePreview(useSamplePreview);
      setAppliedRange(range);
      const newestDay = groupLedgerDays(displayedLedger.transactions, displayedLedger.openingBalance)[0];
      setExpandedDays(newestDay ? new Set([newestDay.date]) : new Set());
    } catch {
      const sampleLedger = createSampleLedger(range.to, range.from);
      setLedger(sampleLedger);
      setSamplePreview(true);
      setSampleLoadWarning(true);
      setAppliedRange(range);
      const newestDay = groupLedgerDays(sampleLedger.transactions, sampleLedger.openingBalance)[0];
      setExpandedDays(newestDay ? new Set([newestDay.date]) : new Set());
    } finally {
      setLoadingLedger(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    async function initialize() {
      setLoadingCustomers(true);
      setLedgerError('');
      try {
        const allCustomers = user ? await listCustomers(user.uid) : [];
        if (!active) return;
        setCustomers(allCustomers);
        let selected = allCustomers.find((item) => item.id === initialCustomerId.current) ?? null;
        if (!selected && initialCustomerId.current) selected = await getCustomerById(initialCustomerId.current);
        if (!selected && !initialCustomerId.current) selected = allCustomers[0] ?? null;
        if (!active) return;
        setCustomer(selected);
        if (selected) await loadLedger(selected, initialRange);
      } catch {
        if (active) setLedgerError("Couldn't load ledger. Please try again.");
      } finally {
        if (active) setLoadingCustomers(false);
      }
    }
    void initialize();
    return () => { active = false; };
  }, [initialRange, initialCustomerId, loadLedger, user]);

  const days = useMemo(() => groupLedgerDays(ledger?.transactions ?? [], ledger?.openingBalance ?? null), [ledger]);

  function openPlaceholder(title: string) {
    router.push({ pathname: ROUTES.placeholder, params: { title, customerId: customer?.id ?? '' } });
  }

  function startNewTransaction() {
    if (customer) router.push({ pathname: ROUTES.newTransaction, params: { customerId: customer.id } });
  }

  function goHome() {
    finishFirstCustomer();
    router.replace(ROUTES.home);
  }

  function navigateDesktop(key: string) {
    if (key === 'dashboard') { goHome(); return; }
    openPlaceholder(key === 'customers' ? 'Customers' : key === 'transactions' ? 'Transactions' : key === 'reports' ? 'Reports' : 'Settings');
  }

  function applyDateRange() {
    if (!customer) { setFilterError('Select a customer to view the ledger.'); return; }
    const from = parseDateInput(fromValue);
    const to = parseDateInput(toValue);
    if (!from || !to) { setFilterError('Enter valid dates in DD-MM-YYYY format.'); return; }
    if (from > to) { setFilterError('From Date cannot be after To Date.'); return; }
    setFilterError('');
    void loadLedger(customer, { from, to });
  }

  function changeCustomer(nextCustomer: Customer) {
    setCustomer(nextCustomer);
    setPickerVisible(false);
    setFilterError('');
    setExpandedDays(new Set());
    setExpandedTransactions(new Set());
    void loadLedger(nextCustomer, appliedRange);
    router.setParams({ customerId: nextCustomer.id, fromDate: toLocalDateKey(appliedRange.from), toDate: toLocalDateKey(appliedRange.to) });
  }

  function toggleDay(date: string) {
    setExpandedDays((current) => { const next = new Set(current); if (next.has(date)) next.delete(date); else next.add(date); return next; });
  }

  function toggleTransaction(id: string) {
    setExpandedTransactions((current) => { const next = new Set(current); if (next.has(id)) next.delete(id); else next.add(id); return next; });
  }

  const filters = <View style={[styles.filters, desktop && styles.filtersDesktop]}>
    <View style={[styles.customerFilter, desktop && styles.customerFilterDesktop]}>
      <Text style={styles.filterLabel}>Customer</Text>
      <Pressable accessibilityRole="button" accessibilityLabel="Select customer" accessibilityState={{ expanded: pickerVisible }} onPress={() => setPickerVisible(true)} style={({ pressed }) => [styles.customerSelect, pressed && styles.pressed]}>
        <View style={styles.selectCopy}>
          <Text numberOfLines={1} style={styles.selectName}>{customer?.name ?? (loadingCustomers ? 'Loading customers...' : 'Select a customer')}</Text>
          <Text numberOfLines={1} style={styles.selectMeta}>{customer ? `${customer.customerCode}${customer.mobile ? `  \u00B7  ${customer.mobile}` : ''}` : 'Choose a customer profile'}</Text>
        </View>
        <Text style={styles.selectChevron}>{'\u2304'}</Text>
      </Pressable>
    </View>
    <View style={[styles.dateRangeFilter, desktop && styles.dateRangeFilterDesktop]}>
      <Text style={styles.filterLabel}>Date Range</Text>
      <View style={styles.dateRangeRow}>
        <DateField label="From Date" value={fromValue} onChangeText={setFromValue} focused={focusedDate === 'from'} onFocus={() => setFocusedDate('from')} onBlur={() => setFocusedDate(null)} />
        <Text style={styles.dateArrow}>{'\u2192'}</Text>
        <DateField label="To Date" value={toValue} onChangeText={setToValue} focused={focusedDate === 'to'} onFocus={() => setFocusedDate('to')} onBlur={() => setFocusedDate(null)} />
      </View>
    </View>
    <View style={[styles.viewButtonWrap, desktop && styles.viewButtonDesktop]}><Button title="View Ledger" onPress={applyDateRange} loading={loadingLedger} disabled={loadingCustomers || !customer} fullWidth /></View>
  </View>;

  return <SafeAreaView style={styles.safeArea}>
    <View style={[styles.shell, desktop && styles.shellDesktop]}>
      {desktop ? <DesktopSidebar onNavigate={navigateDesktop} /> : null}
      <View style={styles.main}>
        {desktop ? <DesktopTopBar accountName={accountName} /> : <MobileLedgerHeader />}
        <ScrollView contentContainerStyle={[styles.scrollContent, desktop && styles.scrollContentDesktop]}>
          <View style={[styles.content, desktop && styles.contentDesktop]}>
            {filters}
            {filterError ? <Text accessibilityRole="alert" style={styles.filterError}>{filterError}</Text> : null}
            {loadingLedger ? <View style={styles.loadingState}><ActivityIndicator color={Colors.accent} /><Text style={styles.loadingText}>Loading Ledger...</Text><View style={styles.skeletonLine} /><View style={styles.skeletonLineShort} /></View>
              : ledgerError ? <Card style={styles.errorState}><Text style={styles.errorTitle}>Could not load ledger.</Text><Text style={styles.errorCopy}>Please try again.</Text><Button title="Retry" onPress={applyDateRange} /></Card>
                : ledger ? <>
                  {samplePreview ? <View style={styles.sampleBanner}>
                    <View style={styles.sampleDot} />
                    <View style={styles.sampleCopy}>
                      <Text style={styles.sampleLabel}>SAMPLE LEDGER PREVIEW</Text>
                      <Text style={styles.sampleCaption}>{sampleLoadWarning ? 'Could not load Firestore data · Example only · Not saved' : 'Illustration only · Not saved to your account'}</Text>
                    </View>
                  </View> : null}
                  <BalancePanel title="Opening Balance" balance={ledger.openingBalance} />
                  {days.length ? <View style={styles.daysList}>{days.map((day) => <DayGroup key={day.date} day={day} expanded={expandedDays.has(day.date)} expandedTransactions={expandedTransactions} onToggle={() => toggleDay(day.date)} onToggleTransaction={toggleTransaction} />)}</View>
                    : <View style={styles.emptyState}><View style={styles.emptyIcon}><Text style={styles.emptyIconText}>{'\u25A4'}</Text></View><Text style={styles.emptyTitle}>No transactions found</Text><Text style={styles.emptyCopy}>There are no transactions for this customer in the selected date range.</Text></View>}
                  <BalancePanel title="Closing Balance" balance={ledger.closingBalance} />
                  {(!ledger.openingBalance || !ledger.closingBalance) ? <Text style={styles.balanceNote}>Historical balances are shown when supported by the available ledger records.</Text> : null}
                </> : <View style={styles.emptyState}><Text style={styles.emptyTitle}>Select a customer</Text><Text style={styles.emptyCopy}>Choose a customer above to view their ledger.</Text></View>}
            {desktop ? <View style={styles.desktopNewTransaction}><NewTransactionButton onPress={startNewTransaction} /></View> : null}
          </View>
        </ScrollView>
        {!desktop ? <View style={styles.mobileAction}><NewTransactionButton onPress={startNewTransaction} /></View> : null}
        {!desktop ? <MobileBottomNavigation active="Home" onHome={goHome} onNavigate={openPlaceholder} /> : null}
      </View>
    </View>
    <CustomerSelector customers={customers} selected={customer} visible={pickerVisible} onClose={() => setPickerVisible(false)} onSelect={changeCustomer} />
  </SafeAreaView>;
}

function NewTransactionButton({ onPress }: { onPress: () => void }) {
  return <Pressable accessibilityRole="button" accessibilityLabel="New Transaction" onPress={onPress} style={({ pressed }) => [styles.newTransactionButton, pressed && styles.pressed]}>
    <Text style={styles.newTransactionPlus} accessibilityElementsHidden>{'+'}</Text><Text style={styles.newTransactionText}>New Transaction</Text>
  </Pressable>;
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: Colors.background },
  shell: { flex: 1, minHeight: 0, backgroundColor: Colors.background },
  shellDesktop: { flexDirection: 'row' },
  main: { flex: 1, minWidth: 0, minHeight: 0 },
  mobileHeader: { minHeight: 60, flexDirection: 'row', alignItems: 'center', paddingHorizontal: Spacing.md, gap: Spacing.sm, borderBottomWidth: 1, borderBottomColor: Colors.border, backgroundColor: Colors.surface },
  mobileBrandIcon: { color: Colors.copperDark, fontSize: 24 },
  mobileBrand: { flex: 1 },
  mobileAccessories: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  mobileBell: { color: Colors.textSecondary, fontSize: 20, paddingHorizontal: Spacing.xs },
  mobileAvatar: { width: 36, height: 36, borderRadius: Radius.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.ledgerSurface },
  mobileAvatarText: { color: Colors.copperDark, fontSize: 12, fontWeight: '700' },
  scrollContent: { flexGrow: 1, paddingBottom: Spacing.lg },
  scrollContentDesktop: { paddingVertical: Spacing.md },
  content: { width: '100%', maxWidth: 820, alignSelf: 'center', paddingHorizontal: Spacing.md, paddingTop: Spacing.md, gap: Spacing.md },
  contentDesktop: { maxWidth: 1420, paddingHorizontal: Spacing.lg, paddingTop: Spacing.sm, gap: Spacing.md },
  filters: { gap: Spacing.md, padding: Spacing.md, borderWidth: 1, borderColor: Colors.borderWarm, borderRadius: Radius.md, backgroundColor: Colors.surface },
  filtersDesktop: { flexDirection: 'row', alignItems: 'flex-end', gap: Spacing.md },
  customerFilter: { gap: 6 },
  customerFilterDesktop: { flex: 1.25, minWidth: 210 },
  dateRangeFilter: { minWidth: 0, gap: 6 },
  dateRangeFilterDesktop: { flex: 1.7 },
  filterLabel: { color: Colors.text, fontSize: Typography.sizeSm, fontWeight: '600' },
  customerSelect: { width: '100%', minHeight: 58, flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, paddingHorizontal: Spacing.md, borderWidth: 1, borderColor: Colors.border, borderRadius: Radius.sm, backgroundColor: Colors.surface },
  selectCopy: { flex: 1, minWidth: 0, gap: 3 },
  selectName: { color: Colors.text, fontSize: Typography.sizeSm, fontWeight: '600' },
  selectMeta: { color: Colors.textSecondary, fontSize: Typography.sizeXs },
  selectChevron: { color: Colors.textSecondary, fontSize: 20 },
  dateRangeRow: { flexDirection: 'row', alignItems: 'flex-end', gap: Spacing.xs },
  dateFieldWrap: { flex: 1, minWidth: 0, gap: 4 },
  dateLabel: { color: Colors.textSecondary, fontSize: 10 },
  dateField: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: Spacing.xs, paddingHorizontal: Spacing.sm, borderWidth: 1, borderColor: Colors.border, borderRadius: Radius.sm, backgroundColor: Colors.surface },
  focusedField: { borderColor: Colors.inputFocus, boxShadow: '0px 0px 0px 2px rgba(176, 141, 60, 0.2)' },
  calendarButton: { minWidth: 28, height: 36, alignItems: 'center', justifyContent: 'center' },
  calendarIcon: { color: Colors.textSecondary, fontSize: 18 },
  dateInput: { flex: 1, minWidth: 0, paddingVertical: Spacing.sm, color: Colors.text, fontSize: Typography.sizeSm },
  dateArrow: { color: Colors.textMuted, fontSize: 18, paddingBottom: 12 },
  viewButtonWrap: { width: '100%', marginTop: 2 },
  viewButtonDesktop: { width: 150, marginTop: 0 },
  filterError: { color: Colors.negative, fontSize: Typography.sizeXs, marginTop: -Spacing.sm },
  sampleBanner: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, padding: Spacing.sm, borderWidth: 1, borderColor: Colors.borderWarm, borderRadius: Radius.sm, backgroundColor: Colors.ledgerSurface },
  sampleDot: { width: 9, height: 9, borderRadius: Radius.pill, backgroundColor: Colors.copperDark },
  sampleCopy: { flex: 1, gap: 2 },
  sampleLabel: { color: Colors.copperDark, fontSize: Typography.sizeXs, fontWeight: '700', letterSpacing: 0.5 },
  sampleCaption: { color: Colors.textSecondary, fontSize: Typography.sizeXs },
  balancePanel: { padding: Spacing.md, borderWidth: 1, borderColor: Colors.borderWarm, borderRadius: Radius.md, backgroundColor: Colors.backgroundSecondary },
  balancePanelCompact: { paddingVertical: Spacing.sm, paddingHorizontal: Spacing.md, backgroundColor: Colors.ledgerSurface },
  balanceHeading: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, paddingBottom: Spacing.sm },
  balanceTitle: { color: Colors.text, fontSize: Typography.sizeSm, fontWeight: '700' },
  balanceValues: { flexDirection: 'row', alignItems: 'center', borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: Colors.borderWarm, paddingTop: Spacing.sm, gap: Spacing.md },
  balanceCell: { flex: 1, minWidth: 0, gap: 3 },
  balanceDivider: { width: StyleSheet.hairlineWidth, alignSelf: 'stretch', backgroundColor: Colors.border },
  balanceLabel: { color: Colors.textSecondary, fontSize: 10, letterSpacing: 0.4 },
  balanceValue: { color: Colors.text, fontSize: Typography.sizeMd, fontWeight: '700', fontVariant: ['tabular-nums'] },
  balanceNote: { marginTop: -Spacing.xs, color: Colors.textMuted, fontSize: Typography.sizeXs },
  daysList: { gap: Spacing.sm },
  dayGroup: { borderWidth: 1, borderColor: Colors.borderWarm, borderRadius: Radius.md, backgroundColor: Colors.backgroundSecondary, overflow: 'hidden' },
  dayHeader: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, paddingHorizontal: Spacing.md },
  dayChevron: { color: Colors.copperDark, fontSize: 19 },
  dayDate: { color: Colors.text, fontSize: Typography.sizeSm, fontWeight: '700' },
  transactionCount: { color: Colors.textSecondary, fontSize: Typography.sizeXs },
  dayEffects: { marginLeft: 'auto' },
  effectSummary: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-end', gap: Spacing.md },
  effectSummaryCompact: { flexDirection: 'column', alignItems: 'flex-end', gap: 2 },
  effectText: { fontSize: Typography.sizeSm, fontWeight: '700', fontVariant: ['tabular-nums'] },
  effectUnavailable: { color: Colors.textMuted, fontSize: 10 },
  dayBody: { paddingHorizontal: Spacing.sm, paddingBottom: Spacing.sm, gap: 6 },
  transactionCard: { borderWidth: 1, borderColor: Colors.border, borderRadius: Radius.sm, backgroundColor: Colors.surface, overflow: 'hidden' },
  transactionRow: { minHeight: 62, flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, paddingHorizontal: Spacing.sm, paddingVertical: 6 },
  transactionIcon: { width: 38, height: 38, borderRadius: Radius.sm, alignItems: 'center', justifyContent: 'center' },
  iconPositive: { backgroundColor: Colors.positiveSubtle },
  iconNegative: { backgroundColor: '#FDECEC' },
  iconRate: { backgroundColor: '#FFF4E9' },
  iconCash: { backgroundColor: '#F0EFFF' },
  iconNeutral: { backgroundColor: Colors.ledgerSurface },
  glyphCanvas: { position: 'relative' },
  cartHandle: { position: 'absolute', width: 6, height: 2, left: 1, top: 4, borderRadius: 2, transform: [{ rotate: '35deg' }] },
  cartBasket: { position: 'absolute', width: 15, height: 10, left: 5, top: 6, borderWidth: 1.8, borderTopWidth: 1.8, borderRadius: 2, transform: [{ skewX: '-10deg' }] },
  cartWheel: { position: 'absolute', width: 4, height: 4, left: 8, top: 18, borderWidth: 1.5, borderRadius: Radius.pill },
  cartWheelRight: { position: 'absolute', width: 4, height: 4, left: 17, top: 18, borderWidth: 1.5, borderRadius: Radius.pill },
  trendLineOne: { position: 'absolute', width: 10, height: 2, left: 2, top: 15, borderRadius: 2, transform: [{ rotate: '-42deg' }] },
  trendLineTwo: { position: 'absolute', width: 12, height: 2, left: 9, top: 10, borderRadius: 2, transform: [{ rotate: '-42deg' }] },
  trendArrowOne: { position: 'absolute', width: 7, height: 2, right: 0, top: 4, borderRadius: 2, transform: [{ rotate: '45deg' }] },
  trendArrowTwo: { position: 'absolute', width: 7, height: 2, right: 0, top: 4, borderRadius: 2, transform: [{ rotate: '-45deg' }] },
  coinBack: { position: 'absolute', width: 12, height: 8, right: 0, top: 3, borderWidth: 1.6, borderRadius: Radius.pill },
  coinMiddle: { position: 'absolute', width: 13, height: 8, left: 4, top: 8, borderWidth: 1.6, borderRadius: Radius.pill },
  coinFront: { position: 'absolute', width: 13, height: 8, left: 1, top: 13, borderWidth: 1.6, borderRadius: Radius.pill },
  scaleTop: { position: 'absolute', width: 5, height: 5, left: 9.5, top: 0, borderWidth: 1.5, borderColor: Colors.copperDark, borderRadius: Radius.pill },
  scalePost: { position: 'absolute', width: 1.7, height: 15, left: 11, top: 4, borderRadius: 2 },
  scaleBase: { position: 'absolute', width: 12, height: 1.7, left: 6, bottom: 1, borderRadius: 2 },
  scaleArm: { position: 'absolute', width: 18, height: 1.7, left: 3, top: 6, borderRadius: 2 },
  scaleLeftCord: { position: 'absolute', width: 1.4, height: 8, left: 5, top: 7, borderRadius: 2, transform: [{ rotate: '12deg' }] },
  scaleRightCord: { position: 'absolute', width: 1.4, height: 8, right: 5, top: 7, borderRadius: 2, transform: [{ rotate: '-12deg' }] },
  scaleLeftPan: { position: 'absolute', width: 8, height: 3, left: 1, top: 14, borderWidth: 1.5, borderTopWidth: 0, borderBottomLeftRadius: 5, borderBottomRightRadius: 5 },
  scaleRightPan: { position: 'absolute', width: 8, height: 3, right: 1, top: 14, borderWidth: 1.5, borderTopWidth: 0, borderBottomLeftRadius: 5, borderBottomRightRadius: 5, borderColor: Colors.copperDark },
  unknownGlyph: { position: 'absolute', width: 7, height: 7, left: 8.5, top: 8.5, borderRadius: Radius.pill },
  transactionCopy: { flex: 1, minWidth: 72, gap: 3 },
  transactionTitle: { color: Colors.text, fontSize: Typography.sizeSm, fontWeight: '600' },
  transactionTime: { color: Colors.textSecondary, fontSize: Typography.sizeXs },
  expandGlyph: { color: Colors.textMuted, fontSize: 18, paddingHorizontal: 2 },
  transactionDetails: { paddingHorizontal: Spacing.md, paddingBottom: Spacing.md, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: Colors.border, gap: Spacing.sm },
  saleItem: { padding: Spacing.sm, borderRadius: Radius.sm, backgroundColor: Colors.backgroundSecondary },
  saleItemTitle: { color: Colors.text, fontSize: Typography.sizeXs, fontWeight: '700', marginBottom: Spacing.xs },
  saleItemColumns: { flexDirection: 'row', gap: Spacing.sm },
  saleItemValue: { flex: 1, gap: 3 },
  saleItemValueText: { textAlign: 'left' },
  saleTotals: { flexDirection: 'row', justifyContent: 'space-between', gap: Spacing.sm, paddingHorizontal: Spacing.xs },
  saleTotalText: { color: Colors.text, fontSize: Typography.sizeXs, fontWeight: '600' },
  detailLine: { minHeight: 32, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.md },
  detailLabel: { color: Colors.textSecondary, fontSize: Typography.sizeXs },
  detailValue: { color: Colors.text, fontSize: Typography.sizeXs, fontWeight: '600', textAlign: 'right' },
  detailPending: { color: Colors.textSecondary, fontSize: Typography.sizeXs, paddingTop: Spacing.md },
  detailEffect: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: Colors.border, paddingTop: Spacing.sm, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  detailEffectLabel: { color: Colors.text, fontSize: Typography.sizeXs, fontWeight: '700' },
  loadingState: { minHeight: 220, alignItems: 'center', justifyContent: 'center', gap: Spacing.md, padding: Spacing.lg },
  loadingText: { color: Colors.textSecondary, fontSize: Typography.sizeSm },
  skeletonLine: { width: '100%', height: 44, borderRadius: Radius.sm, backgroundColor: Colors.warmSurface },
  skeletonLineShort: { width: '76%', height: 44, borderRadius: Radius.sm, backgroundColor: Colors.warmSurface },
  errorState: { alignItems: 'center', gap: Spacing.sm, padding: Spacing.xl },
  errorTitle: { color: Colors.text, fontSize: Typography.sizeMd, fontWeight: '700' },
  errorCopy: { color: Colors.textSecondary, fontSize: Typography.sizeSm },
  emptyState: { minHeight: 176, alignItems: 'center', justifyContent: 'center', gap: Spacing.sm, padding: Spacing.xl, borderWidth: 1, borderColor: Colors.borderWarm, borderRadius: Radius.md, backgroundColor: Colors.surface },
  emptyIcon: { width: 42, height: 42, borderRadius: Radius.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.ledgerSurface },
  emptyIconText: { color: Colors.copperDark, fontSize: 21 },
  emptyTitle: { color: Colors.text, fontSize: Typography.sizeMd, fontWeight: '700', textAlign: 'center' },
  emptyCopy: { maxWidth: 420, color: Colors.textSecondary, fontSize: Typography.sizeSm, lineHeight: 21, textAlign: 'center' },
  desktopNewTransaction: { alignItems: 'flex-end', paddingTop: Spacing.xs },
  mobileAction: { paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm, backgroundColor: Colors.background },
  newTransactionButton: { minHeight: 52, minWidth: 220, alignSelf: 'flex-end', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Spacing.sm, paddingHorizontal: Spacing.lg, borderRadius: Radius.sm, backgroundColor: Colors.copperDark },
  newTransactionPlus: { color: Colors.surface, fontSize: 23, lineHeight: 26 },
  newTransactionText: { color: Colors.surface, fontSize: Typography.sizeSm, fontWeight: '700' },
  calendarBackdrop: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: Spacing.lg, backgroundColor: 'rgba(31, 41, 55, 0.35)' },
  calendarCard: { width: '100%', maxWidth: 360, padding: Spacing.md, borderRadius: Radius.lg, borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.surface, boxShadow: '0px 12px 32px rgba(31, 41, 55, 0.18)' },
  calendarHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: Spacing.sm },
  monthArrow: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: Radius.pill, backgroundColor: Colors.warmSurface },
  monthArrowText: { color: Colors.accentDark, fontSize: 24 },
  monthTitle: { color: Colors.text, fontSize: Typography.sizeMd, fontWeight: '700' },
  calendarGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  weekday: { width: '14.2857%', height: 36, textAlign: 'center', textAlignVertical: 'center', color: Colors.textSecondary, fontSize: Typography.sizeXs, fontWeight: '700' },
  calendarDay: { width: '14.2857%', height: 42, alignItems: 'center', justifyContent: 'center', borderRadius: Radius.pill },
  calendarDaySelected: { backgroundColor: Colors.accent },
  calendarDayText: { color: Colors.text, fontSize: Typography.sizeSm },
  calendarDaySelectedText: { color: Colors.surface, fontWeight: '700' },
  calendarCancel: { alignSelf: 'flex-end', paddingVertical: Spacing.sm, paddingHorizontal: Spacing.md, marginTop: Spacing.xs },
  calendarCancelText: { color: Colors.accentDark, fontSize: Typography.sizeSm, fontWeight: '600' },
  pressed: { opacity: 0.78 },
});
