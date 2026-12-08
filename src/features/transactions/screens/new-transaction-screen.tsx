import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, BackHandler, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowDownLeft, ArrowLeft, ArrowUpRight, BookOpenText, CalendarDays, Check, ChevronDown, ChevronUp, CircleAlert, Clock3, Coins, Info, Package, Pencil, Plus, Scale, Scissors, Search, ShoppingCart, Trash } from 'lucide-react-native';

import { AppHeader } from '@/components/layout/app-header';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { CustomerSelector } from '@/features/customers/components/customer-selector';
import { getCustomerById, listCustomers } from '@/features/customers/services/customer-service';
import type { Customer } from '@/features/customers/types';
import { useAuth } from '@/features/auth/auth-provider';
import { ROUTES } from '@/constants/routes';
import { APP_NAME } from '@/constants/app';
import { DesktopSidebar, DesktopTopBar } from '@/components/shared';
import { saveTransactionDraft } from '@/features/transactions/services/transaction-service';
import type { OpeningBalance, TransactionDraft, TransactionSavePayload } from '@/features/transactions/types';
import { calculateEstimatedClosingBalance, calculateNewSaleTotals, calculateSaleItem, calculateTransactionEffect } from '@/features/transactions/utils/transaction-calculations';
import { mapDraftsToSaveInput } from '@/features/transactions/utils/transaction-mapper';
import { validateTransactionDrafts } from '@/features/transactions/utils/transaction-validation';
import { Colors, Radius, Spacing, Typography } from '@/theme';

type Props = { initialCustomerId?: string };
type DraftKind = TransactionDraft['type'];

const draftTitles: Record<DraftKind, string> = {
  NEW_SALE: 'New Sale', OLD_SALE: 'Old Sale', RATE_CUT: 'Rate Cutting', CASH_PAID_RECEIVED: 'Cash Paid / Received', CASH_GIVEN: 'Cash Given',
};

function makeId(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}

function money(paise: number) {
  return `₹${new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(paise / 100)}`;
}

function amountDisplay(value: number, positive = false, currency = false) {
  const absolute = Math.abs(value);
  const body = currency ? money(absolute) : `${absolute.toFixed(3)} KG`;
  return `${value > 0 && positive ? '+' : value < 0 ? '−' : ''}${body}`;
}

function parseDate(value: string): Date | null {
  const match = /^(\d{2})-(\d{2})-(\d{4})$/.exec(value.trim());
  if (!match) return null;
  const date = new Date(Number(match[3]), Number(match[2]) - 1, Number(match[1]));
  return date.getFullYear() === Number(match[3]) && date.getMonth() === Number(match[2]) - 1 && date.getDate() === Number(match[1]) ? date : null;
}

function dateText(date: Date) {
  return `${String(date.getDate()).padStart(2, '0')}-${String(date.getMonth() + 1).padStart(2, '0')}-${date.getFullYear()}`;
}

function parseTime(value: string): { hours: number; minutes: number } | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(value.trim());
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  return hours < 24 && minutes < 60 ? { hours, minutes } : null;
}

function timeText(date: Date) {
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

function newDraft(type: DraftKind): TransactionDraft {
  if (type === 'NEW_SALE') return { id: makeId('tx'), type, makingChargeRate: '', saleItems: [{ id: makeId('item'), grossWeight: '', touch: '' }] };
  if (type === 'OLD_SALE') return { id: makeId('tx'), type, saleItems: [{ id: makeId('item'), grossWeight: '', touch: '' }] };
  if (type === 'RATE_CUT') return { id: makeId('tx'), type, weight: '', rate: '' };
  if (type === 'CASH_PAID_RECEIVED') return { id: makeId('tx'), type, amount: '' };
  return { id: makeId('tx'), type, amount: '' };
}

function DraftTypeIcon({ type, size = 20, color = Colors.copperDark }: { type: DraftKind; size?: number; color?: string }) {
  const iconProps = { size, color, strokeWidth: 2 };
  if (type === 'NEW_SALE') return <ShoppingCart {...iconProps} />;
  if (type === 'OLD_SALE') return <Package {...iconProps} />;
  if (type === 'RATE_CUT') return <Scissors {...iconProps} />;
  if (type === 'CASH_PAID_RECEIVED') return <ArrowDownLeft {...iconProps} />;
  return <ArrowUpRight {...iconProps} />;
}

function NumberField({ label, value, onChange, unit, issue, compact = false }: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  unit?: string;
  issue?: string;
  compact?: boolean;
}) {
  return <View style={[styles.numberFieldWrap, compact && styles.numberFieldCompact]}>
    <Text style={styles.fieldLabel}>{label}</Text>
    <View style={[styles.numberInputShell, issue && styles.numberInputError]}>
      <TextInput accessibilityLabel={label} keyboardType="decimal-pad" value={value} onChangeText={(text) => onChange(text.replace(/[^\d.]/g, '').replace(/(\..*)\./g, '$1'))} placeholder="0.000" placeholderTextColor={Colors.textMuted} style={styles.numberInput} selectTextOnFocus />
      {unit ? <Text style={styles.fieldUnit}>{unit}</Text> : null}
    </View>
    {issue ? <Text accessibilityRole="alert" style={styles.fieldError}>{issue}</Text> : null}
  </View>;
}

function MoneyField({ label, value, onChange, issue, compact = false, unit }: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  issue?: string;
  compact?: boolean;
  unit?: string;
}) {
  return <View style={[styles.numberFieldWrap, compact && styles.numberFieldCompact]}>
    {label ? <Text style={styles.fieldLabel}>{label}</Text> : null}
    <View style={[styles.numberInputShell, issue && styles.numberInputError]}>
      <Text style={styles.currencyMark}>₹</Text>
      <TextInput accessibilityLabel={label || 'Making charge rate'} keyboardType="decimal-pad" value={value} onChangeText={(text) => onChange(text.replace(/[^\d.]/g, '').replace(/(\..*)\./g, '$1'))} placeholder="0.00" placeholderTextColor={Colors.textMuted} style={styles.numberInput} selectTextOnFocus />
      {unit ? <Text style={styles.fieldUnit}>{unit}</Text> : null}
    </View>
    {issue ? <Text accessibilityRole="alert" style={styles.fieldError}>{issue}</Text> : null}
  </View>;
}

function SaleItemsEditor({ draft, onChange, issueFor }: {
  draft: Extract<TransactionDraft, { type: 'NEW_SALE' | 'OLD_SALE' }>;
  onChange: (next: typeof draft) => void;
  issueFor: (field: string, itemId?: string) => string | undefined;
}) {
  const isNewSale = draft.type === 'NEW_SALE';
  const totals = isNewSale ? calculateNewSaleTotals(draft.saleItems, draft.makingChargeRate) : null;
  const netTotal = draft.saleItems.reduce((sum, item) => sum + (calculateSaleItem(item).netWeight ?? 0), 0);

  function changeItem(itemId: string, field: 'grossWeight' | 'touch', value: string) {
    onChange({ ...draft, saleItems: draft.saleItems.map((item) => item.id === itemId ? { ...item, [field]: value } : item) } as typeof draft);
  }

  return <View style={styles.saleEditor}>
    <Text style={styles.subsectionLabel}>SALE ITEMS</Text>
    {draft.saleItems.map((item, index) => {
      const calculated = calculateSaleItem(item);
      return <View key={item.id} style={styles.saleItemCard}>
        <View style={styles.saleItemHeading}><Text style={styles.saleItemName}>Item {index + 1}</Text><Pressable accessibilityRole="button" accessibilityLabel={`Remove item ${index + 1}`} onPress={() => onChange({ ...draft, saleItems: draft.saleItems.filter((current) => current.id !== item.id) } as typeof draft)} style={styles.iconButton}><Trash size={19} color={Colors.negative} strokeWidth={2} /></Pressable></View>
        <View style={styles.saleItemFields}>
          <NumberField label="Gross Weight" value={item.grossWeight} unit="KG" compact onChange={(value) => changeItem(item.id, 'grossWeight', value)} issue={issueFor('grossWeight', item.id)} />
          <NumberField label="Touch" value={item.touch} compact onChange={(value) => changeItem(item.id, 'touch', value)} issue={issueFor('touch', item.id)} />
          <View style={[styles.numberFieldWrap, styles.numberFieldCompact]}><Text style={styles.fieldLabel}>Net Weight</Text><View style={styles.calculatedValue}><Text style={[styles.calculatedText, styles.positiveText]}>{calculated.netWeight === null ? '—' : `+${calculated.netWeight.toFixed(3)} KG`}</Text></View></View>
        </View>
      </View>;
    })}
    {issueFor('saleItems') ? <Text accessibilityRole="alert" style={styles.fieldError}>{issueFor('saleItems')}</Text> : null}
    <Pressable accessibilityRole="button" accessibilityLabel="Add Sale Item" onPress={() => onChange({ ...draft, saleItems: [...draft.saleItems, { id: makeId('item'), grossWeight: '', touch: '' }] } as typeof draft)} style={({ pressed }) => [styles.addItemButton, pressed && styles.pressed]}><Plus size={17} color={Colors.copperDark} strokeWidth={2} /><Text style={styles.addItemText}>Add Sale Item</Text></Pressable>
    {isNewSale && totals ? <View style={styles.saleTotalsCard}>
      <View style={styles.summaryLine}><Text style={styles.summaryLabel}>Total Gross Weight</Text><Text style={styles.summaryValue}>{totals.grossWeight.toFixed(3)} KG</Text></View>
      <View style={styles.summaryLine}><Text style={styles.summaryLabel}>Total Net Weight</Text><Text style={[styles.summaryValue, styles.positiveText]}>+{totals.netWeight.toFixed(3)} KG</Text></View>
      <View style={[styles.summaryLine, styles.rateLine]}><Text style={styles.summaryLabel}>Making Charge Rate</Text><MoneyField label="" unit="/ KG" compact value={draft.makingChargeRate} onChange={(makingChargeRate) => onChange({ ...draft, makingChargeRate })} issue={issueFor('makingChargeRate')} /></View>
      <View style={styles.summaryLine}><Text style={styles.summaryLabel}>Making Charges</Text><Text style={[styles.summaryValue, styles.positiveText]}>+{money(totals.makingChargesPaise)}</Text></View>
    </View> : !isNewSale ? <View style={styles.saleTotalsCard}><View style={styles.summaryLine}><Text style={styles.summaryLabel}>Total Net Weight</Text><Text style={[styles.summaryValue, styles.negativeText]}>−{netTotal.toFixed(3)} KG</Text></View></View> : null}
  </View>;
}

function DraftEditor({ draft, expanded, onToggle, onDelete, onUpdate, issueFor }: {
  draft: TransactionDraft;
  expanded: boolean;
  onToggle: () => void;
  onDelete: () => void;
  onUpdate: (next: TransactionDraft) => void;
  issueFor: (field: string, itemId?: string) => string | undefined;
}) {
  const effect = calculateTransactionEffect(draft);
  return <View style={styles.draftCard}>
    <View style={styles.draftHeader}>
      <View style={styles.draftIcon}><DraftTypeIcon type={draft.type} size={20} color={draft.type === 'CASH_PAID_RECEIVED' ? Colors.negative : Colors.copperDark} /></View>
      <Pressable accessibilityRole="button" accessibilityLabel={`${expanded ? 'Collapse' : 'Expand'} ${draftTitles[draft.type]}`} accessibilityState={{ expanded }} onPress={onToggle} style={styles.draftSummary}>
        <Text numberOfLines={1} style={styles.draftTitle}>{draftTitles[draft.type]}</Text>
        <Text style={styles.draftSubTitle}>{draft.type === 'NEW_SALE' || draft.type === 'OLD_SALE' ? `${draft.saleItems.length} Sale ${draft.saleItems.length === 1 ? 'Item' : 'Items'}` : 'Tap edit to review values'}</Text>
      </Pressable>
      <View style={styles.effectColumn}>
        {effect.weight !== 0 ? <Text style={[styles.effectValue, { color: effect.weight > 0 ? Colors.positive : Colors.negative }]}>{amountDisplay(effect.weight, true)}</Text> : null}
        {effect.cashPaise !== 0 ? <Text style={[styles.effectValue, { color: effect.cashPaise > 0 ? Colors.positive : Colors.negative }]}>{amountDisplay(effect.cashPaise, true, true)}</Text> : null}
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel={`Edit ${draftTitles[draft.type]}`} onPress={onToggle} style={styles.iconButton}><Pencil size={18} color={Colors.textSecondary} strokeWidth={2} /></Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel={`Delete ${draftTitles[draft.type]}`} onPress={onDelete} style={styles.iconButton}><Trash size={19} color={Colors.negative} strokeWidth={2} /></Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel={`${expanded ? 'Collapse' : 'Expand'} ${draftTitles[draft.type]}`} onPress={onToggle} style={styles.chevronButton}>{expanded ? <ChevronUp size={19} color={Colors.textSecondary} /> : <ChevronDown size={19} color={Colors.textSecondary} />}</Pressable>
    </View>
    {expanded ? <View style={styles.draftBody}>
      {draft.type === 'NEW_SALE' || draft.type === 'OLD_SALE' ? <SaleItemsEditor draft={draft} onChange={onUpdate} issueFor={issueFor} /> : null}
      {draft.type === 'RATE_CUT' ? <View style={styles.inlineFields}><NumberField label="Rate Cut Weight" value={draft.weight} unit="KG" onChange={(weight) => onUpdate({ ...draft, weight })} issue={issueFor('weight')} /><MoneyField label="Rate per KG" value={draft.rate} onChange={(rate) => onUpdate({ ...draft, rate })} issue={issueFor('rate')} /></View> : null}
      {draft.type === 'CASH_PAID_RECEIVED' || draft.type === 'CASH_GIVEN' ? <MoneyField label="Amount" value={draft.amount} onChange={(amount) => onUpdate({ ...draft, amount })} issue={issueFor('amount')} /> : null}
      <View style={styles.effectFooter}><Text style={styles.effectCaption}>Transaction effect</Text><View style={styles.effectFooterValues}>
        {effect.weight !== 0 ? <Text style={[styles.effectFooterValue, { color: effect.weight > 0 ? Colors.positive : Colors.negative }]}>{amountDisplay(effect.weight, true)}</Text> : null}
        {effect.cashPaise !== 0 ? <Text style={[styles.effectFooterValue, { color: effect.cashPaise > 0 ? Colors.positive : Colors.negative }]}>{amountDisplay(effect.cashPaise, true, true)}</Text> : null}
      </View></View>
    </View> : null}
  </View>;
}

function ConfirmDialog({ visible, title, message, primary, secondary, onPrimary, onSecondary, success = false }: {
  visible: boolean; title: string; message: string; primary: string; secondary?: string; onPrimary: () => void; onSecondary?: () => void; success?: boolean;
}) {
  return <Modal transparent visible={visible} animationType="fade" onRequestClose={onSecondary ?? onPrimary}>
    <View style={styles.dialogBackdrop}><View style={styles.dialogCard}>
      <View style={[styles.dialogMark, success && styles.dialogMarkSuccess]}>{success ? <Check size={24} color={Colors.positive} strokeWidth={2.5} /> : <CircleAlert size={24} color={Colors.copperDark} strokeWidth={2} />}</View>
      <Text style={styles.dialogTitle}>{title}</Text><Text style={styles.dialogMessage}>{message}</Text>
      {secondary ? <View style={styles.dialogActions}><Button title={secondary} variant="outline" onPress={onSecondary} /><Button title={primary} onPress={onPrimary} /></View> : <Button title={primary} onPress={onPrimary} fullWidth />}
    </View></View>
  </Modal>;
}

export default function NewTransactionScreen({ initialCustomerId }: Props) {
  const params = useLocalSearchParams<{ customerId?: string }>();
  const routeCustomerId = initialCustomerId ?? (typeof params.customerId === 'string' ? params.customerId : '');
  const router = useRouter();
  const { width } = useWindowDimensions();
  const desktop = width >= 1080;
  const { user, finishFirstCustomer } = useAuth();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [retryCount, setRetryCount] = useState(0);
  const [pickerVisible, setPickerVisible] = useState(false);
  const [drafts, setDrafts] = useState<TransactionDraft[]>([]);
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());
  const [dateValue, setDateValue] = useState(() => dateText(new Date()));
  const [timeValue, setTimeValue] = useState(() => timeText(new Date()));
  const [validationVisible, setValidationVisible] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [leaveDialog, setLeaveDialog] = useState(false);
  const [successDialog, setSuccessDialog] = useState(false);
  const [initialDate, setInitialDate] = useState(() => new Date());
  const clientRequestId = useRef<string | null>(null);
  const saveInFlight = useRef(false);
  const pendingLeave = useRef<(() => void) | null>(null);
  const openingBalance: OpeningBalance = useMemo(() => customer ? { weight: customer.currentWeightBalance, cashPaise: customer.currentCashBalance } : { weight: 0, cashPaise: 0 }, [customer]);
  const estimatedBalance = useMemo(() => calculateEstimatedClosingBalance(openingBalance, drafts), [openingBalance, drafts]);
  const issues = useMemo(() => validateTransactionDrafts(drafts), [drafts]);
  const dateError = parseDate(dateValue) ? '' : 'Enter a valid date in DD-MM-YYYY format.';
  const timeError = parseTime(timeValue) ? '' : 'Enter time in 24-hour HH:MM format.';
  const transactionDate = useMemo(() => {
    const parsedDate = parseDate(dateValue);
    const parsedTime = parseTime(timeValue);
    if (!parsedDate || !parsedTime) return new Date(initialDate);
    parsedDate.setHours(parsedTime.hours, parsedTime.minutes, 0, 0);
    return parsedDate;
  }, [dateValue, initialDate, timeValue]);
  const accountName = user?.displayName?.trim() || user?.email?.split('@')[0] || 'Account';
  const hasChanges = drafts.length > 0 || dateValue !== dateText(transactionDate) || timeValue !== timeText(transactionDate);

  useEffect(() => {
    let active = true;
    async function loadCustomers() {
      setLoading(true);
      setLoadError('');
      try {
        const results = user ? await listCustomers(user.uid) : [];
        let selected = results.find((item) => item.id === routeCustomerId) ?? null;
        if (!selected && routeCustomerId) selected = await getCustomerById(routeCustomerId);
        if (!active) return;
        setCustomers(results);
        setCustomer(selected ?? results[0] ?? null);
      } catch {
        if (active) setLoadError('Could not load customers. Check your connection and try again.');
      } finally {
        if (active) setLoading(false);
      }
    }
    void loadCustomers();
    return () => { active = false; };
  }, [retryCount, routeCustomerId, user]);

  useEffect(() => {
    if (Platform.OS !== 'web' || !hasChanges) return;
    const beforeUnload = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ''; };
    window.addEventListener('beforeunload', beforeUnload);
    return () => window.removeEventListener('beforeunload', beforeUnload);
  }, [hasChanges]);

  useEffect(() => {
    if (Platform.OS !== 'android' || !hasChanges) return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => { setLeaveDialog(true); return true; });
    return () => subscription.remove();
  }, [hasChanges]);

  function requestLeave(action: () => void) {
    if (hasChanges) { pendingLeave.current = action; setLeaveDialog(true); }
    else action();
  }

  function back() {
    if (router.canGoBack()) router.back();
    else router.replace(ROUTES.home);
  }

  function discardAndLeave() {
    setDrafts([]);
    setLeaveDialog(false);
    const action = pendingLeave.current;
    pendingLeave.current = null;
    (action ?? back)();
  }

  function addDraft(type: DraftKind) {
    const draft = newDraft(type);
    clientRequestId.current = null;
    setSaveError('');
    setDrafts((current) => [...current, draft]);
    setExpandedIds((current) => new Set(current).add(draft.id));
  }

  function updateDraft(draftId: string, nextDraft: TransactionDraft) {
    clientRequestId.current = null;
    setSaveError('');
    setDrafts((current) => current.map((draft) => draft.id === draftId ? nextDraft : draft));
  }

  function deleteDraft(draftId: string) {
    clientRequestId.current = null;
    setSaveError('');
    setDrafts((current) => current.filter((draft) => draft.id !== draftId));
    setExpandedIds((current) => { const next = new Set(current); next.delete(draftId); return next; });
  }

  function toggleDraft(draftId: string) {
    setExpandedIds((current) => { const next = new Set(current); if (next.has(draftId)) next.delete(draftId); else next.add(draftId); return next; });
  }

  function issueFor(draftId: string) {
    return (field: string, itemId?: string) => validationVisible ? issues.find((issue) => issue.draftId === draftId && issue.field === field && issue.itemId === itemId)?.message : undefined;
  }

  function selectCustomer(next: Customer) {
    setCustomer(next);
    setPickerVisible(false);
    clientRequestId.current = null;
    router.setParams({ customerId: next.id });
  }

  function requestCustomerChange(next: Customer) {
    if (next.id === customer?.id) { setPickerVisible(false); return; }
    requestLeave(() => selectCustomer(next));
  }

  function updateDateValue(value: string) {
    clientRequestId.current = null;
    setSaveError('');
    setDateValue(value);
  }

  function updateTimeValue(value: string) {
    clientRequestId.current = null;
    setSaveError('');
    setTimeValue(value);
  }

  async function save() {
    if (saveInFlight.current) return;
    setValidationVisible(true);
    if (!customer || !drafts.length || issues.length || dateError || timeError) return;
    setSaveError('');
    if (!clientRequestId.current) clientRequestId.current = makeId('request');
    const payload: TransactionSavePayload = {
      clientRequestId: clientRequestId.current,
      businessId: customer.businessId,
      customerId: customer.id,
      transactionDate,
      transactions: mapDraftsToSaveInput(drafts),
    };
    saveInFlight.current = true;
    setSaving(true);
    try {
      await saveTransactionDraft(payload);
      setSuccessDialog(true);
      setDrafts([]);
      clientRequestId.current = null;
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : "Couldn't save transaction. Please try again.");
    } finally {
      saveInFlight.current = false;
      setSaving(false);
    }
  }

  function viewLedger() {
    const fromDate = new Date(transactionDate.getFullYear(), transactionDate.getMonth(), 1);
    router.replace({ pathname: ROUTES.customerLedger, params: { customerId: customer?.id ?? '', fromDate: `${fromDate.getFullYear()}-${String(fromDate.getMonth() + 1).padStart(2, '0')}-01`, toDate: `${transactionDate.getFullYear()}-${String(transactionDate.getMonth() + 1).padStart(2, '0')}-${String(transactionDate.getDate()).padStart(2, '0')}` } });
  }

  function resetForNewTransaction() {
    setDrafts([]);
    setSuccessDialog(false);
    clientRequestId.current = null;
    const newDate = new Date();
    setInitialDate(newDate);
    setDateValue(dateText(newDate));
    setTimeValue(timeText(newDate));
  }

  function navigateDesktop(key: string) {
    if (key === 'transactions') return;
    requestLeave(() => {
      if (key === 'dashboard') { finishFirstCustomer(); router.replace(ROUTES.home); }
      else router.push({ pathname: ROUTES.placeholder, params: { title: key === 'customers' ? 'Customers' : key === 'reports' ? 'Reports' : 'Settings' } });
    });
  }

  const controls = <View style={styles.typeActions}>
    {(['NEW_SALE', 'OLD_SALE', 'RATE_CUT', 'CASH_PAID_RECEIVED', 'CASH_GIVEN'] as DraftKind[]).map((type) => <Pressable key={type} accessibilityRole="button" accessibilityLabel={`Add ${draftTitles[type]}`} onPress={() => addDraft(type)} style={({ pressed }) => [styles.typeAction, pressed && styles.pressed]}>
      <DraftTypeIcon type={type} size={17} /><Text style={styles.typeActionText}>{draftTitles[type]}</Text>
    </Pressable>)}
  </View>;

  const actionBar = <View style={[styles.actionBar, desktop && styles.actionBarDesktop]}>
    <Button title="Cancel" variant="outline" onPress={() => requestLeave(back)} disabled={saving} />
    <Button title={saving ? 'Saving...' : 'Save Transaction'} onPress={() => void save()} loading={saving} disabled={saving || !drafts.length || (validationVisible && issues.length > 0) || Boolean(dateError || timeError)} />
  </View>;

  return <SafeAreaView style={styles.safeArea}>
    <View style={[styles.shell, desktop && styles.shellDesktop]}>
      {desktop ? <DesktopSidebar activeKey="transactions" onNavigate={navigateDesktop} /> : null}
      <View style={styles.main}>
        {desktop ? <DesktopTopBar accountName={accountName} /> : <View style={styles.mobileTop}><BookOpenText size={22} color={Colors.copperDark} strokeWidth={1.9} /><AppHeader title={APP_NAME} style={styles.mobileBrand} /></View>}
        <KeyboardAvoidingView style={styles.body} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.scrollContent, desktop && styles.scrollContentDesktop]}>
            <View style={[styles.content, desktop && styles.contentDesktop]}>
              <View style={styles.pageHeading}>
                <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => requestLeave(back)} style={styles.backButton}><ArrowLeft size={21} color={Colors.text} strokeWidth={2} /></Pressable>
                <Text style={styles.pageTitle}>New Transaction</Text>
              </View>
              {loading ? <View style={styles.loading}><ActivityIndicator color={Colors.accent} /><Text style={styles.helperText}>Loading customers...</Text></View> : loadError ? <Card style={styles.errorCard}><Text style={styles.errorText}>{loadError}</Text><Button title="Retry" onPress={() => setRetryCount((value) => value + 1)} /></Card> : <>
                <View style={[styles.contextRow, desktop && styles.contextRowDesktop]}>
                  <View style={styles.contextBlock}>
                    <Text style={styles.sectionEyebrow}>CUSTOMER</Text>
                    <View style={styles.customerCard}>
                      <View style={styles.customerAvatar}><Text style={styles.customerAvatarText}>{customer?.name?.trim().charAt(0).toUpperCase() || '?'}</Text></View>
                      <View style={styles.customerCopy}><Text numberOfLines={1} style={styles.customerName}>{customer?.name ?? 'Select a customer'}</Text><Text numberOfLines={1} style={styles.customerMeta}>{customer ? `${customer.customerCode}${customer.mobile ? ` · ${customer.mobile}` : ''}` : 'Choose a customer profile'}</Text></View>
                      <Pressable accessibilityRole="button" accessibilityLabel="Change customer" onPress={() => setPickerVisible(true)} style={styles.changeButton}><Search size={16} color={Colors.textSecondary} strokeWidth={2} /><Text style={styles.changeText}>Change</Text></Pressable>
                    </View>
                  </View>
                  <View style={styles.contextBlock}>
                    <Text style={styles.sectionEyebrow}>TRANSACTION DATE &amp; TIME</Text>
                    <View style={styles.dateTimeRow}>
                      <View style={styles.dateControl}><CalendarDays size={17} color={Colors.textSecondary} strokeWidth={1.9} /><TextInput accessibilityLabel="Transaction date" value={dateValue} onChangeText={updateDateValue} placeholder="DD-MM-YYYY" maxLength={10} style={styles.dateTimeInput} /></View>
                      <View style={styles.dateDivider} />
                      <View style={styles.timeControl}><Clock3 size={17} color={Colors.textSecondary} strokeWidth={1.9} /><TextInput accessibilityLabel="Transaction time in 24-hour format" value={timeValue} onChangeText={updateTimeValue} placeholder="HH:MM" maxLength={5} style={styles.dateTimeInput} /></View>
                    </View>
                    {dateError || timeError ? <Text accessibilityRole="alert" style={styles.fieldError}>{dateError || timeError}</Text> : null}
                  </View>
                </View>

                <View style={styles.openingCard}>
                  <View style={styles.openingHeader}><Scale size={19} color={Colors.copperDark} strokeWidth={2} /><Text style={styles.openingTitle}>Opening Balance</Text><Text style={styles.readOnlyTag}>READ ONLY</Text></View>
                  <View style={styles.balancePair}>
                    <View style={styles.balanceColumn}><View style={styles.balanceLabelRow}><Scale size={14} color={Colors.textSecondary} /><Text style={styles.balanceLabel}>Weight</Text></View><Text style={styles.balanceValue}>{openingBalance.weight.toFixed(3)} KG</Text></View>
                    <View style={styles.balanceDivider} />
                    <View style={styles.balanceColumn}><View style={styles.balanceLabelRow}><Coins size={14} color={Colors.textSecondary} /><Text style={styles.balanceLabel}>Cash</Text></View><Text style={styles.balanceValue}>{money(openingBalance.cashPaise)}</Text></View>
                  </View>
                </View>

                <View style={styles.transactionsSection}>
                  <Text style={styles.sectionEyebrow}>TRANSACTIONS</Text>
                  {controls}
                  {drafts.map((draft) => <DraftEditor key={draft.id} draft={draft} expanded={expandedIds.has(draft.id)} onToggle={() => toggleDraft(draft.id)} onDelete={() => deleteDraft(draft.id)} onUpdate={(next) => updateDraft(draft.id, next)} issueFor={issueFor(draft.id)} />)}
                  {drafts.length === 0 ? <View style={styles.emptyDraft}><Text style={styles.emptyDraftText}>Choose a transaction type to start a local draft.</Text></View> : null}
                  {validationVisible && issues.length ? <Text accessibilityRole="alert" style={styles.fieldError}>Fix the highlighted fields before saving.</Text> : null}
                </View>

                <View style={styles.estimatedCard}>
                  <View style={styles.estimatedHeading}><Text style={styles.estimatedTitle}>ESTIMATED CLOSING BALANCE</Text><Info accessibilityLabel="Estimated from unsaved changes" size={15} color={Colors.textSecondary} strokeWidth={2} /></View>
                  <View style={styles.balancePair}>
                    <View style={styles.balanceColumn}><Text style={styles.balanceLabel}>Weight</Text><Text style={styles.estimatedValue}>{estimatedBalance.weight.toFixed(3)} KG</Text></View>
                    <View style={styles.balanceDivider} />
                    <View style={styles.balanceColumn}><Text style={styles.balanceLabel}>Cash</Text><Text style={styles.estimatedValue}>{money(estimatedBalance.cashPaise)}</Text></View>
                  </View>
                  <View style={styles.estimatedHelpRow}><Info size={14} color={Colors.textSecondary} strokeWidth={1.9} /><Text style={styles.estimatedHelp}>Based on your current unsaved changes</Text></View>
                </View>
                {saveError ? <View accessibilityRole="alert" style={styles.saveError}><Text style={styles.saveErrorTitle}>Couldn&apos;t save transaction</Text><Text style={styles.saveErrorText}>{saveError}</Text></View> : null}
                {desktop ? actionBar : null}
              </>}
            </View>
          </ScrollView>
          {!desktop && !loading && !loadError ? actionBar : null}
        </KeyboardAvoidingView>
      </View>
    </View>
    <CustomerSelector customers={customers} selected={customer} visible={pickerVisible} onClose={() => setPickerVisible(false)} onSelect={requestCustomerChange} />
    <ConfirmDialog visible={leaveDialog} title="Unsaved Changes" message="You have changes that haven't been saved." primary="Discard Changes" secondary="Keep Editing" onSecondary={() => { pendingLeave.current = null; setLeaveDialog(false); }} onPrimary={discardAndLeave} />
    <ConfirmDialog visible={Boolean(saveError)} title="Couldn't save transaction" message={saveError} primary="Keep Editing" onPrimary={() => setSaveError('')} />
    <ConfirmDialog visible={successDialog} title="Transaction saved" message="Ledger updated successfully." primary="New Transaction" secondary="View Ledger" onSecondary={viewLedger} onPrimary={resetForNewTransaction} success />
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: Colors.background }, shell: { flex: 1, minHeight: 0 }, shellDesktop: { flexDirection: 'row' }, main: { flex: 1, minWidth: 0, minHeight: 0 }, body: { flex: 1, minHeight: 0 },
  mobileTop: { minHeight: 58, flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, paddingHorizontal: Spacing.md, borderBottomWidth: 1, borderBottomColor: Colors.border, backgroundColor: Colors.surface }, mobileBrandMark: { fontSize: 24, color: Colors.accentDark }, mobileBrand: { flex: 1, minHeight: 56 },
  scrollContent: { flexGrow: 1, paddingBottom: Spacing.md }, scrollContentDesktop: { paddingVertical: Spacing.md }, content: { width: '100%', maxWidth: 800, alignSelf: 'center', gap: Spacing.md, paddingHorizontal: Spacing.md, paddingTop: Spacing.md }, contentDesktop: { maxWidth: 1180, paddingHorizontal: Spacing.lg, paddingTop: Spacing.sm },
  pageHeading: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: Spacing.sm }, backButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: Radius.sm }, backGlyph: { color: Colors.text, fontSize: 30, lineHeight: 32 }, pageTitle: { color: Colors.text, fontSize: Typography.sizeXl, fontWeight: '700' }, sectionEyebrow: { color: Colors.textSecondary, fontSize: Typography.sizeXs, fontWeight: '700', letterSpacing: 0.45 },
  contextRow: { gap: Spacing.md }, contextRowDesktop: { flexDirection: 'row', alignItems: 'stretch' }, contextBlock: { flex: 1, minWidth: 0, gap: Spacing.xs }, customerCard: { minHeight: 66, flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, paddingHorizontal: Spacing.sm, borderWidth: 1, borderColor: Colors.border, borderRadius: Radius.sm, backgroundColor: Colors.surface }, customerAvatar: { width: 40, height: 40, borderRadius: Radius.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.ledgerSurface }, customerAvatarText: { color: Colors.copperDark, fontSize: Typography.sizeSm, fontWeight: '700' }, customerCopy: { flex: 1, minWidth: 0, gap: 3 }, customerName: { color: Colors.text, fontSize: Typography.sizeSm, fontWeight: '700' }, customerMeta: { color: Colors.textSecondary, fontSize: Typography.sizeXs }, changeButton: { minWidth: 74, minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, paddingHorizontal: Spacing.sm, borderWidth: 1, borderColor: Colors.borderWarm, borderRadius: Radius.sm }, changeGlyph: { color: Colors.textSecondary, fontSize: 18 }, changeText: { color: Colors.textSecondary, fontSize: Typography.sizeXs },
  dateTimeRow: { minHeight: 66, flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, paddingHorizontal: Spacing.sm, borderWidth: 1, borderColor: Colors.border, borderRadius: Radius.sm, backgroundColor: Colors.surface }, dateControl: { flex: 1.25, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: Spacing.xs }, timeControl: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: Spacing.xs }, dateGlyph: { color: Colors.textSecondary, fontSize: 18 }, dateTimeInput: { flex: 1, minWidth: 0, paddingVertical: Spacing.sm, color: Colors.text, fontSize: Typography.sizeSm }, dateDivider: { width: 1, height: 28, backgroundColor: Colors.border },
  trashIcon: { width: 18, height: 20, position: 'relative' }, trashLid: { position: 'absolute', left: 1, top: 3, width: 16, height: 2, borderRadius: 1, backgroundColor: Colors.negative }, trashHandle: { position: 'absolute', left: 6, top: 0, width: 6, height: 2, borderRadius: 1, backgroundColor: Colors.negative }, trashBody: { position: 'absolute', left: 3, top: 6, width: 12, height: 13, borderWidth: 1.6, borderColor: Colors.negative, borderBottomLeftRadius: 3, borderBottomRightRadius: 3 }, trashRibOne: { position: 'absolute', left: 7, top: 9, width: 1.5, height: 7, borderRadius: 1, backgroundColor: Colors.negative }, trashRibTwo: { position: 'absolute', left: 11, top: 9, width: 1.5, height: 7, borderRadius: 1, backgroundColor: Colors.negative },
  openingCard: { padding: Spacing.md, borderWidth: 1, borderColor: Colors.borderWarm, borderRadius: Radius.md, backgroundColor: Colors.ledgerSurface }, openingHeader: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, paddingBottom: Spacing.sm }, openingGlyph: { color: Colors.copperDark, fontSize: 20 }, openingTitle: { flex: 1, color: Colors.text, fontSize: Typography.sizeSm, fontWeight: '700' }, readOnlyTag: { color: Colors.textMuted, fontSize: 9, letterSpacing: 0.5 }, balancePair: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md }, balanceColumn: { flex: 1, minWidth: 0, gap: 3 }, balanceDivider: { width: 1, alignSelf: 'stretch', backgroundColor: Colors.borderWarm }, balanceLabel: { color: Colors.textSecondary, fontSize: Typography.sizeXs }, balanceValue: { color: Colors.text, fontSize: Typography.sizeMd, fontWeight: '700', fontVariant: ['tabular-nums'] },
  transactionsSection: { gap: Spacing.sm }, typeActions: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.xs }, typeAction: { minHeight: 42, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: Spacing.sm, borderWidth: 1, borderColor: Colors.borderWarm, borderRadius: Radius.sm, backgroundColor: Colors.surface }, typeActionPlus: { color: Colors.copperDark, fontSize: 17, fontWeight: '700' }, typeActionText: { color: Colors.text, fontSize: Typography.sizeXs, fontWeight: '600' },
  draftCard: { overflow: 'hidden', borderWidth: 1, borderColor: Colors.border, borderRadius: Radius.sm, backgroundColor: Colors.surface }, draftHeader: { minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: Spacing.xs, paddingHorizontal: Spacing.xs }, draftIcon: { width: 38, height: 38, alignItems: 'center', justifyContent: 'center', borderRadius: Radius.sm, backgroundColor: Colors.ledgerSurface }, draftIconGlyph: { fontSize: 24, fontWeight: '600' }, draftSummary: { flex: 1, minWidth: 80, justifyContent: 'center', gap: 3, paddingVertical: Spacing.xs }, draftTitle: { color: Colors.text, fontSize: Typography.sizeSm, fontWeight: '700' }, draftSubTitle: { color: Colors.textSecondary, fontSize: Typography.sizeXs }, effectColumn: { minWidth: 70, alignItems: 'flex-end', gap: 3 }, effectValue: { fontSize: Typography.sizeXs, fontWeight: '700', fontVariant: ['tabular-nums'] }, iconButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: Radius.sm }, editGlyph: { color: Colors.textSecondary, fontSize: 20 }, deleteGlyph: { color: Colors.negative, fontSize: 21 }, chevronButton: { width: 36, height: 44, alignItems: 'center', justifyContent: 'center' }, chevron: { color: Colors.textSecondary, fontSize: 23 }, draftBody: { padding: Spacing.sm, borderTopWidth: 1, borderTopColor: Colors.border, gap: Spacing.sm },
  saleEditor: { gap: Spacing.xs }, subsectionLabel: { color: Colors.textSecondary, fontSize: 10, fontWeight: '700' }, saleItemCard: { padding: Spacing.sm, borderWidth: 1, borderColor: Colors.borderWarm, borderRadius: Radius.sm, backgroundColor: Colors.backgroundSecondary }, saleItemHeading: { minHeight: 38, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, saleItemName: { color: Colors.text, fontSize: Typography.sizeXs, fontWeight: '700' }, saleItemFields: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm }, numberFieldWrap: { flex: 1, minWidth: 145, gap: 5 }, numberFieldCompact: { minWidth: 90 }, fieldLabel: { color: Colors.textSecondary, fontSize: Typography.sizeXs }, numberInputShell: { minHeight: 46, flexDirection: 'row', alignItems: 'center', gap: Spacing.xs, paddingHorizontal: Spacing.sm, borderWidth: 1, borderColor: Colors.border, borderRadius: Radius.sm, backgroundColor: Colors.surface }, numberInputError: { borderColor: Colors.negative }, numberInput: { flex: 1, minWidth: 0, paddingVertical: Spacing.xs, color: Colors.text, fontSize: Typography.sizeSm, textAlign: 'right', fontVariant: ['tabular-nums'] }, fieldUnit: { color: Colors.textSecondary, fontSize: Typography.sizeXs }, currencyMark: { color: Colors.text, fontSize: Typography.sizeSm, fontWeight: '600' }, fieldError: { color: Colors.negative, fontSize: 11 }, calculatedValue: { minHeight: 46, justifyContent: 'center' }, calculatedText: { fontSize: Typography.sizeSm, fontWeight: '700', textAlign: 'right', fontVariant: ['tabular-nums'] }, positiveText: { color: Colors.positive }, negativeText: { color: Colors.negative },
  addItemButton: { minHeight: 40, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, borderWidth: 1, borderStyle: 'dashed', borderColor: Colors.borderWarm, borderRadius: Radius.sm }, addItemPlus: { color: Colors.copperDark, fontSize: 18 }, addItemText: { color: Colors.copperDark, fontSize: Typography.sizeXs, fontWeight: '600' }, saleTotalsCard: { padding: Spacing.sm, borderRadius: Radius.sm, backgroundColor: Colors.backgroundSecondary, gap: Spacing.xs }, summaryLine: { minHeight: 24, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.sm }, summaryLabel: { flex: 1, color: Colors.textSecondary, fontSize: Typography.sizeXs }, summaryValue: { color: Colors.text, fontSize: Typography.sizeXs, fontWeight: '700', fontVariant: ['tabular-nums'] }, rateLine: { alignItems: 'flex-start', borderTopWidth: 1, borderTopColor: Colors.borderWarm, paddingTop: Spacing.xs }, inlineFields: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm }, effectFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: Spacing.xs, borderTopWidth: 1, borderTopColor: Colors.border }, effectCaption: { color: Colors.textSecondary, fontSize: Typography.sizeXs }, effectFooterValue: { fontSize: Typography.sizeXs, fontWeight: '700', textAlign: 'right' }, emptyDraft: { minHeight: 55, alignItems: 'center', justifyContent: 'center', padding: Spacing.sm, borderWidth: 1, borderStyle: 'dashed', borderColor: Colors.border, borderRadius: Radius.sm }, emptyDraftText: { color: Colors.textMuted, fontSize: Typography.sizeXs, textAlign: 'center' },
  effectFooterValues: { alignItems: 'flex-end', gap: 2 },
  estimatedCard: { padding: Spacing.md, borderWidth: 1, borderColor: Colors.borderWarm, borderRadius: Radius.md, backgroundColor: Colors.ledgerSurface }, estimatedHeading: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs, paddingBottom: Spacing.sm }, estimatedTitle: { color: Colors.copperDark, fontSize: Typography.sizeXs, fontWeight: '700' }, infoMark: { color: Colors.textSecondary, fontSize: 15 }, estimatedValue: { color: Colors.text, fontSize: Typography.sizeLg, fontWeight: '700', fontVariant: ['tabular-nums'] }, estimatedHelp: { paddingTop: Spacing.sm, color: Colors.textSecondary, fontSize: Typography.sizeXs }, actionBar: { flexDirection: 'row', gap: Spacing.sm, paddingHorizontal: Spacing.md, paddingTop: Spacing.sm, paddingBottom: Spacing.sm, borderTopWidth: 1, borderTopColor: Colors.border, backgroundColor: Colors.surface }, actionBarDesktop: { justifyContent: 'flex-end', paddingHorizontal: 0, borderTopWidth: 0, backgroundColor: 'transparent' },
  balanceLabelRow: { flexDirection: 'row', alignItems: 'center', gap: 5 }, estimatedHelpRow: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingTop: Spacing.sm },
  loading: { minHeight: 240, alignItems: 'center', justifyContent: 'center', gap: Spacing.sm }, errorCard: { alignItems: 'center', gap: Spacing.sm }, errorText: { color: Colors.negative, textAlign: 'center' }, saveError: { padding: Spacing.md, borderWidth: 1, borderColor: '#E8B4B4', borderRadius: Radius.sm, backgroundColor: '#FFF6F5', gap: Spacing.xs }, saveErrorTitle: { color: Colors.negative, fontSize: Typography.sizeSm, fontWeight: '700' }, saveErrorText: { color: Colors.textSecondary, fontSize: Typography.sizeXs }, helperText: { color: Colors.textSecondary, fontSize: Typography.sizeXs }, pressed: { opacity: 0.78 },
  dialogBackdrop: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.lg, backgroundColor: 'rgba(25, 30, 35, 0.42)' }, dialogCard: { width: '100%', maxWidth: 410, padding: Spacing.lg, alignItems: 'center', borderRadius: Radius.lg, borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.surface, gap: Spacing.sm, boxShadow: '0px 12px 32px rgba(31, 41, 55, 0.18)' }, dialogMark: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center', borderRadius: Radius.pill, backgroundColor: '#FFF0D4' }, dialogMarkSuccess: { backgroundColor: Colors.positiveSubtle }, dialogMarkGlyph: { color: Colors.copperDark, fontSize: 24, fontWeight: '700' }, dialogTitle: { color: Colors.text, fontSize: Typography.sizeMd, fontWeight: '700', textAlign: 'center' }, dialogMessage: { color: Colors.textSecondary, fontSize: Typography.sizeSm, textAlign: 'center', lineHeight: 21 }, dialogActions: { width: '100%', flexDirection: 'row', justifyContent: 'center', gap: Spacing.sm, paddingTop: Spacing.sm },
});

