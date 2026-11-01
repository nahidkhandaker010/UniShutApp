import { useRef, useState, type ComponentRef } from 'react';
import { AccessibilityInfo, Image, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';
import Icon, { IconName } from '../components/Icon';
import { demoShuttle as bus } from '../data/demoShuttle';
import { colors as c } from '../theme';

type Sheet = 'reserve' | 'signin' | 'notifications' | 'tracking' | null;

export default function LandingScreen() {
  const { width } = useWindowDimensions();
  const pagePadding = width < 360 ? 20 : 24;
  const headlineSize = Math.min(34, (Math.min(width, 560) - pagePadding * 2) / 11.8);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const [sheet, setSheet] = useState<Sheet>(null);
  const [notify, setNotify] = useState(false);
  const [seat, setSeat] = useState<number | null>(null);
  const [reservedSeat, setReservedSeat] = useState<number | null>(null);
  const [name, setName] = useState('');
  const [draftName, setDraftName] = useState('');
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [radarY, setRadarY] = useState(0);
  const occupied = bus.occupiedSeats + (reservedSeat ? 1 : 0);
  const open = (value: Sheet) => { setError(''); setSheet(value); };
  const toggleAlert = () => {
    setNotify(value => !value);
    AccessibilityInfo.announceForAccessibility(notify ? 'Demo arrival alert disabled' : 'Demo arrival alert enabled');
  };
  const track = () => {
    scroll.current?.scrollTo({ y: Math.max(0, radarY - 20), animated: true });
    open('tracking');
  };

  return <View style={s.root}>
    <ScrollView ref={scroll} contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
      <View style={[s.page, { paddingHorizontal: pagePadding }]}>
        <View style={s.header}>
          <View style={s.logo} accessibilityLabel="uniShut, campus in motion">
            <View style={s.logoMark}><Icon name="bus" size={24} color={c.orange} /></View>
            <View><Text style={s.logoText}>uni<Text style={s.orange}>Shut</Text><Text style={{ color: c.green }}>.</Text></Text><Text style={s.logoCaption}>CAMPUS IN MOTION</Text></View>
          </View>
          <View style={s.headerActions}>
            <Pressable accessibilityRole="button" accessibilityLabel="Open notifications" onPress={() => open('notifications')} style={s.iconButton}><Icon name="bell" size={19} />{notify && <View style={s.notificationDot} />}</Pressable>
            <Pressable accessibilityRole="button" onPress={() => open('signin')} style={s.signInButton}><Text numberOfLines={1} style={s.signInText}>{name || 'Sign In'}</Text></Pressable>
            <Pressable accessibilityRole="button" onPress={() => open('reserve')} style={({ pressed }) => [s.getStarted, pressed && s.pressed]}><Text style={s.getStartedText}>Get Started</Text></Pressable>
          </View>
        </View>

        <View style={s.hero}>
          <View style={s.eyebrowRow}><Text style={s.eyebrow}>SMART UIU SHUTTLE</Text><View style={s.eyebrowDivider} /><View style={s.dot} /><Text style={s.uniTrack}>UniTrack</Text></View>
          <Text accessibilityRole="header" style={[s.headline, { fontSize: headlineSize, lineHeight: headlineSize + 7 }]}>Your Shuttle.{`\n`}<Text style={s.orange}>Your Seat.</Text> Your Journey.</Text>
          <Text style={s.subtitle}>Live tracking, easy queue, one-tap boarding.</Text>
          <View style={s.heroButtons}>
            <Pressable accessibilityRole="button" onPress={() => open('reserve')} style={({ pressed }) => [s.primaryButton, s.heroButton, pressed && s.pressed]}><Text style={s.primaryText}>{reservedSeat ? `Seat ${reservedSeat} reserved` : 'Reserve Seat'}</Text><Icon name={reservedSeat ? 'check' : 'arrow'} size={17} color={c.white} /></Pressable>
            <Pressable accessibilityRole="button" onPress={track} style={({ pressed }) => [s.secondaryButton, s.heroButton, pressed && s.pressed]}><Text style={s.secondaryText}>Track Shuttle</Text><Icon name="navigation" size={16} /></Pressable>
          </View>
        </View>

        <View style={s.photoFrame}>
          <Image source={require('../../assets/campus-shuttle.png')} style={s.campusPhoto} resizeMode="cover" accessibilityLabel="UIU campus shuttle in front of United International University" />
          <View style={s.photoBadge}><View style={s.dot} /><Text style={s.photoBadgeText}>YOUR CAMPUS. CONNECTED.</Text></View>
        </View>

        <View onLayout={event => setRadarY(event.nativeEvent.layout.y)} style={s.radarSection}>
          <View style={s.sectionHeading}><View style={s.row}><Icon name="radar" size={18} color={c.orangeDark} /><Text style={s.sectionTitle}>LIVE RADAR PREVIEW</Text></View><View style={s.row}><View style={s.smallDot} /><Text style={s.demoLabel}>Demo data</Text></View></View>
          <View style={s.radarCard}>
            <View style={s.busHeading}>
              <View style={[s.row, { gap: 8 }]}><View style={s.busBadge}><Icon name="bus" size={17} color={c.orangeDark} /></View><Text style={s.busName}>{bus.name}</Text></View>
              <View style={[s.row, { gap: 7 }]}><View style={s.enRoute}><View style={s.tinyDot} /><Text style={s.enRouteText}>EN ROUTE</Text></View><Text style={s.minutes}>{bus.arrivalMinutes} mins away</Text></View>
            </View>
            <View style={s.routeLabels}><Text style={s.routeText}>{bus.origin}</Text><Text style={s.nextStop}>{bus.nextStop} <Text style={s.nextHint}>(Next)</Text></Text><Text style={s.routeDestination}>{bus.destination}</Text></View>
            <View style={s.routeTrack}><View style={s.trackBackground} /><View style={s.trackProgress} /><View style={s.startDot} /><View style={s.trackEnd} /><View style={s.busMarker}><Icon name="bus" color={c.white} size={16} /></View></View>
            <View style={s.routeTimes}><Text style={s.timeText}>Dep. {bus.departure}</Text><Text style={s.timeText}>{bus.distanceKm} km distance</Text><Text style={s.timeText}>ETA {bus.arrival}</Text></View>
            <View style={s.cardDivider} />
            <View style={s.telemetry}><View style={s.row}><Icon name="speed" size={16} color={c.orangeDark} /><Text style={s.telemetryText}>Live Speed <Text style={s.bold}>{bus.speedKmh} km/h</Text></Text></View><View style={s.row}><Icon name="seat" size={16} color={c.orangeDark} /><Text style={s.seatCount}>{occupied}/{bus.capacity} Seats</Text></View></View>
            <Pressable accessibilityRole="switch" aria-checked={notify} accessibilityState={{ checked: notify }} accessibilityLabel="Demo arrival alert" onPress={toggleAlert} style={({ pressed }) => [s.notifyButton, notify && s.notifyActive, pressed && s.pressed]}><Icon name={notify ? 'check' : 'bell'} size={15} color={notify ? c.green : c.ink} /><Text style={[s.notifyText, notify && { color: c.green }]}>{notify ? 'Arrival alert enabled' : 'Notify Arrival via App'}</Text></Pressable>
            {notify && <Text style={s.alertNote}>Saved for this preview. Push alerts will connect later.</Text>}
          </View>
        </View>
        <View style={s.trustRow}><Icon name="card" size={15} color={c.muted} /><Text style={s.trustText}>Your university ID. Your boarding pass.</Text></View>
        <View style={s.footer}><Text style={s.footerText}>Made for the UIU community</Text><View style={s.footerDot} /><Text style={s.footerText}>uniShut © 2026</Text></View>
      </View>
    </ScrollView>

    <Modal visible={sheet !== null} transparent animationType="slide" onRequestClose={() => setSheet(null)}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={s.modalRoot}>
        <Pressable style={s.backdrop} accessibilityRole="button" accessibilityLabel="Close dialog" onPress={() => setSheet(null)} />
        <View style={s.sheet} accessibilityViewIsModal>
          <View style={s.sheetHandle} />
          <View style={s.sheetHeading}><View><Text style={s.sheetEyebrow}>UNISHUT PREVIEW</Text><Text accessibilityRole="header" style={s.sheetTitle}>{sheet === 'reserve' ? (reservedSeat ? 'Your seat is ready.' : 'Pick your seat.') : sheet === 'signin' ? 'Welcome aboard.' : sheet === 'tracking' ? 'Your next shuttle.' : 'Your arrival alerts.'}</Text></View><Pressable accessibilityRole="button" accessibilityLabel="Close dialog" onPress={() => setSheet(null)} style={s.closeButton}><Icon name="close" /></Pressable></View>
          <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={s.sheetContent}>
            {sheet === 'reserve' && <>
              <Text style={s.sheetDescription}>{bus.name} · {bus.nextStop} → {bus.destination}</Text>
              {reservedSeat ? <View style={s.confirmation}><View style={s.confirmIcon}><Icon name="check" color={c.green} size={30} /></View><Text style={s.confirmationTitle}>Seat {reservedSeat}</Text><Text style={s.sheetDescription}>Demo reservation confirmed. In the full app, tap your university RFID card when boarding.</Text><Text style={s.sampleNotice}>This preview does not create a real booking.</Text><Pressable accessibilityRole="button" style={s.secondaryButton} onPress={() => { setReservedSeat(null); setSeat(null); }}><Text style={s.secondaryText}>Cancel demo reservation</Text></Pressable></View> : <>
                <View style={s.seatLegend}>{(['Available', 'Taken', 'Selected'] as const).map((label, i) => <View key={label} style={s.row}><View style={[s.legendSquare, i === 1 && { backgroundColor: '#E9ECE5' }, i === 2 && { backgroundColor: c.orange, borderColor: c.orange }]} /><Text style={s.legendText}>{label}</Text></View>)}</View>
                <View style={s.seatMap}>
                  <View style={s.driverRow}>
                    <View style={s.row}>
                      <Icon name="arrow" size={16} color={c.orangeDark} />
                      <Text style={s.driverLabel}>ENTRANCE</Text>
                    </View>
                    <View style={s.row}>
                      <Text style={s.driverLabel}>DRIVER</Text>
                      <Icon name="speed" size={20} color={c.muted} />
                    </View>
                  </View>
                  {Array.from({ length: 7 }, (_, row) => <View key={row} style={s.seatRow}>{Array.from({ length: 4 }, (_, col) => {
                    const number = row * 4 + col + 1;
                    const taken = bus.unavailableSeats.includes(number);
                    return <Pressable key={number} accessibilityRole="button" accessibilityLabel={`Seat ${number}${taken ? ', unavailable' : ''}`} accessibilityState={{ disabled: taken, selected: seat === number }} disabled={taken} onPress={() => setSeat(number)} style={[s.seat, col === 2 && { marginLeft: 24 }, taken && s.seatTaken, seat === number && s.seatSelected]}><Text style={[s.seatNumber, taken && { color: '#A0A69F' }, seat === number && { color: c.white }]}>{number.toString().padStart(2, '0')}</Text></Pressable>;
                  })}</View>)}
                </View>
                <Pressable accessibilityRole="button" disabled={!seat} onPress={() => { if (seat) { setReservedSeat(seat); AccessibilityInfo.announceForAccessibility(`Demo seat ${seat} reserved`); } }} style={[s.primaryButton, !seat && s.disabled]}><Text style={s.primaryText}>{seat ? `Confirm demo seat ${seat}` : 'Select an available seat'}</Text><Icon name="arrow" color={c.white} size={18} /></Pressable>
                <Text style={s.sampleNotice}>Sample seats only. No real reservation is submitted.</Text>
              </>}
            </>}
            {sheet === 'signin' && <>
              <Text style={s.sheetDescription}>Try the landing page with your name. Account authentication will be connected later.</Text>
              <Text style={s.fieldLabel}>YOUR NAME</Text><TextInput accessibilityLabel="Your name" placeholder="e.g. Nahid" placeholderTextColor={c.muted} value={draftName} onChangeText={setDraftName} style={s.input} autoComplete="name" maxLength={30} />
              <Text style={s.fieldLabel}>UNIVERSITY EMAIL</Text><TextInput accessibilityLabel="University email" placeholder="you@university.edu" placeholderTextColor={c.muted} value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoComplete="email" style={s.input} />
              {!!error && <Text accessibilityRole="alert" style={s.errorText}>{error}</Text>}
              <Pressable accessibilityRole="button" style={s.primaryButton} onPress={() => { if (!draftName.trim() || !/^\S+@\S+\.\S+$/.test(email)) { setError('Enter your name and a valid email to try the preview.'); return; } setName(draftName.trim()); setSheet(null); }}><Text style={s.primaryText}>Continue preview</Text><Icon name="arrow" size={18} color={c.white} /></Pressable>
              <Text style={s.sampleNotice}>Demo only · No account or login session is created.</Text>
            </>}
            {sheet === 'tracking' && <>
              <View style={s.trackingHero}><View style={s.busBadge}><Icon name="bus" color={c.orangeDark} size={24} /></View><Text style={s.sheetTitle}>{bus.arrivalMinutes} minutes away</Text><Text style={s.sheetDescription}>{bus.name} · Next stop: {bus.nextStop}</Text></View>
              {([{ icon: 'pin', label: 'Current route', value: `${bus.origin} → ${bus.destination}` }, { icon: 'clock', label: 'Estimated arrival', value: bus.arrival }, { icon: 'seat', label: 'Seats available', value: `${bus.capacity - occupied} of ${bus.capacity}` }] satisfies { icon: IconName; label: string; value: string }[]).map(item => <View key={item.label} style={s.detailRow}><Icon name={item.icon} color={c.orangeDark} /><View><Text style={s.detailLabel}>{item.label}</Text><Text style={s.detailValue}>{item.value}</Text></View></View>)}
              <Text style={s.sampleNotice}>Demo snapshot. Live GPS and 5–10 second polling will be connected in the backend phase.</Text>
            </>}
            {sheet === 'notifications' && <>
              <Text style={s.sheetDescription}>Get a heads-up before your shuttle reaches your stop.</Text>
              <View style={s.detailRow}><Icon name="bell" color={c.orangeDark} /><View style={{ flex: 1 }}><Text style={s.detailValue}>{bus.name}</Text><Text style={s.detailLabel}>{notify ? 'Demo arrival alert is enabled' : 'No arrival alert enabled yet'}</Text></View></View>
              <Pressable accessibilityRole="button" style={s.primaryButton} onPress={toggleAlert}><Text style={s.primaryText}>{notify ? 'Turn off demo alert' : 'Enable demo alert'}</Text><Icon name={notify ? 'close' : 'bell'} color={c.white} size={18} /></Pressable>
              <Text style={s.sampleNotice}>Local preview only. No push notification or device permission is requested.</Text>
            </>}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  </View>;
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: c.white }, scroll: { flexGrow: 1 },
  page: { width: '100%', maxWidth: 560, alignSelf: 'center', paddingHorizontal: 24, paddingBottom: 24 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 20, gap: 8 },
  logo: { flexDirection: 'row', alignItems: 'center', gap: 5 }, logoMark: { width: 30, height: 32, alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '-8deg' }] },
  logoText: { fontSize: 22, fontWeight: '900', letterSpacing: -1.1, color: c.ink }, logoCaption: { fontSize: 5.4, letterSpacing: 1.05, fontWeight: '700', color: c.muted, marginTop: 1 },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 7 }, iconButton: { minWidth: 40, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  notificationDot: { width: 5, height: 5, backgroundColor: c.orange, borderRadius: 3, position: 'absolute', top: 10, right: 9 },
  signInButton: { minHeight: 44, justifyContent: 'center', maxWidth: 60 }, signInText: { fontSize: 12, fontWeight: '600', color: c.ink },
  getStarted: { backgroundColor: c.orange, paddingHorizontal: 13, minHeight: 38, justifyContent: 'center', borderRadius: 20 }, getStartedText: { color: c.white, fontSize: 11, fontWeight: '700' },
  hero: { paddingTop: 17 }, row: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  eyebrowRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 15 }, eyebrow: { fontSize: 9, letterSpacing: 0.8, fontWeight: '800', color: c.orangeDark },
  eyebrowDivider: { width: 1, height: 10, backgroundColor: '#D7DDD4', marginHorizontal: 4 }, dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: c.green }, uniTrack: { color: c.ink, fontSize: 10, fontWeight: '600' },
  headline: { fontSize: 29, lineHeight: 36, fontWeight: '800', letterSpacing: -1.05, color: c.ink }, orange: { color: c.orangeDark }, subtitle: { color: '#4D534E', fontSize: 12.5, lineHeight: 20, marginTop: 11 },
  heroButtons: { flexDirection: 'row', gap: 10, marginTop: 20, marginBottom: 25 }, heroButton: { flex: 1, paddingHorizontal: 9 },
  primaryButton: { backgroundColor: c.orange, borderRadius: 26, minHeight: 47, paddingHorizontal: 19, paddingVertical: 12, flexDirection: 'row', gap: 8, justifyContent: 'center', alignItems: 'center' }, primaryText: { color: c.white, fontSize: 12, fontWeight: '700' },
  secondaryButton: { backgroundColor: c.white, borderColor: '#303C32', borderWidth: 1, borderRadius: 26, minHeight: 47, paddingHorizontal: 16, paddingVertical: 12, flexDirection: 'row', gap: 7, justifyContent: 'center', alignItems: 'center' }, secondaryText: { color: c.ink, fontSize: 12, fontWeight: '600' },
  pressed: { opacity: 0.7, transform: [{ scale: 0.98 }] },
  photoFrame: { overflow: 'hidden', borderRadius: 7, backgroundColor: '#E6F3F6', position: 'relative' }, campusPhoto: { width: '100%', aspectRatio: 276 / 151 },
  photoBadge: { position: 'absolute', bottom: 11, left: 11, borderRadius: 20, paddingHorizontal: 9, paddingVertical: 6, flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: 'rgba(255,255,255,0.94)' }, photoBadgeText: { fontSize: 7, fontWeight: '800', letterSpacing: 0.6, color: c.ink },
  radarSection: { marginTop: 28 }, sectionHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 15 }, sectionTitle: { fontSize: 9, fontWeight: '800', letterSpacing: 0.6, color: c.ink },
  smallDot: { height: 4, width: 4, borderRadius: 2, backgroundColor: '#A3A99E' }, demoLabel: { fontSize: 9, color: c.muted },
  radarCard: { padding: 15, borderWidth: 1, borderColor: c.line, borderRadius: 17, backgroundColor: c.white, boxShadow: '0px 5px 24px rgba(31,46,26,0.035)' },
  busHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 5, flexWrap: 'wrap', rowGap: 10 }, busBadge: { width: 30, height: 30, backgroundColor: c.orangeLight, alignItems: 'center', justifyContent: 'center', borderRadius: 9 }, busName: { color: c.ink, fontSize: 12, fontWeight: '700' },
  enRoute: { flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: c.greenLight, borderRadius: 10, paddingVertical: 4, paddingHorizontal: 6 }, tinyDot: { width: 4, height: 4, borderRadius: 2, backgroundColor: c.green }, enRouteText: { color: c.green, fontWeight: '800', fontSize: 7 }, minutes: { fontSize: 8, fontWeight: '600', color: c.orangeDark },
  routeLabels: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 24, gap: 4 }, routeText: { color: c.ink, fontSize: 9, fontWeight: '500' }, nextStop: { fontSize: 9, fontWeight: '700', color: c.orangeDark }, nextHint: { color: c.ink, fontWeight: '400', fontSize: 8 }, routeDestination: { fontSize: 9, color: c.muted },
  routeTrack: { height: 27, justifyContent: 'center', marginTop: 3 }, trackBackground: { height: 4, borderRadius: 3, backgroundColor: '#E9EBE6', position: 'absolute', width: '100%' }, trackProgress: { height: 4, borderRadius: 3, backgroundColor: c.orange, position: 'absolute', width: '65%' },
  startDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: c.ink, position: 'absolute', left: 0 }, trackEnd: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#DDE2D8', position: 'absolute', right: 0 }, busMarker: { position: 'absolute', left: '61%', height: 28, width: 28, borderRadius: 14, backgroundColor: c.orange, borderWidth: 3, borderColor: '#FFE4D0', alignItems: 'center', justifyContent: 'center' },
  routeTimes: { flexDirection: 'row', justifyContent: 'space-between', gap: 3, marginTop: 2 }, timeText: { color: '#4E554D', fontSize: 8 }, cardDivider: { height: 1, backgroundColor: '#F0F1ED', marginTop: 20, marginBottom: 13 },
  telemetry: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }, telemetryText: { fontSize: 10, color: '#4E554D' }, bold: { fontWeight: '700', color: c.ink }, seatCount: { fontSize: 10, color: c.orangeDark, fontWeight: '700' },
  notifyButton: { marginTop: 14, minHeight: 40, borderRadius: 22, borderColor: '#CDD3C8', borderWidth: 1, flexDirection: 'row', gap: 7, alignItems: 'center', justifyContent: 'center' }, notifyActive: { borderColor: '#BDDCCB', backgroundColor: c.greenLight }, notifyText: { fontSize: 10, fontWeight: '600', color: c.ink }, alertNote: { fontSize: 9, color: c.green, textAlign: 'center', marginTop: 8, lineHeight: 14 },
  trustRow: { flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center', marginTop: 21 }, trustText: { fontSize: 10, color: c.muted }, footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 18 }, footerText: { fontSize: 8, color: '#9CA294' }, footerDot: { width: 2, height: 2, borderRadius: 1, backgroundColor: '#AFB5A8' },
  modalRoot: { flex: 1, justifyContent: 'flex-end' }, backdrop: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: 'rgba(19,28,23,0.43)' }, sheet: { width: '100%', maxWidth: 560, alignSelf: 'center', maxHeight: '90%', backgroundColor: c.white, borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: 24, paddingTop: 10 },
  sheetHandle: { height: 4, width: 36, backgroundColor: '#DDE1D7', borderRadius: 3, alignSelf: 'center', marginBottom: 22 }, sheetHeading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15 }, sheetEyebrow: { fontSize: 8, fontWeight: '800', letterSpacing: 1.2, color: c.orangeDark, marginBottom: 7 }, sheetTitle: { fontSize: 25, letterSpacing: -0.6, fontWeight: '800', color: c.ink }, closeButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', backgroundColor: c.surface, borderRadius: 22 },
  sheetContent: { paddingBottom: 38, gap: 14 }, sheetDescription: { fontSize: 13, lineHeight: 21, color: c.muted },
  seatLegend: { flexDirection: 'row', gap: 15, justifyContent: 'center', marginVertical: 5 }, legendSquare: { width: 10, height: 10, borderRadius: 3, borderColor: '#C9D0C1', borderWidth: 1 }, legendText: { fontSize: 10, color: c.muted },
  seatMap: { padding: 16, borderRadius: 22, borderWidth: 1, borderColor: c.line, alignSelf: 'center', width: '100%', maxWidth: 310, backgroundColor: c.surface, gap: 8 }, driverRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }, driverLabel: { fontSize: 8, letterSpacing: 1, color: c.muted, fontWeight: '600' }, seatRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 }, seat: { flex: 1, minHeight: 39, borderRadius: 9, borderBottomWidth: 3, borderWidth: 1, borderColor: '#CDD4C5', backgroundColor: c.white, alignItems: 'center', justifyContent: 'center' }, seatTaken: { backgroundColor: '#E9ECE5', borderColor: '#E2E6DC' }, seatSelected: { backgroundColor: c.orange, borderColor: c.orangeDark }, seatNumber: { fontSize: 12, fontWeight: '600', color: c.ink }, disabled: { opacity: 0.45 },
  sampleNotice: { fontSize: 10, lineHeight: 17, color: c.muted, textAlign: 'center' }, confirmation: { alignItems: 'center', gap: 16, paddingVertical: 20 }, confirmIcon: { width: 66, height: 66, borderRadius: 33, backgroundColor: c.greenLight, alignItems: 'center', justifyContent: 'center' }, confirmationTitle: { color: c.ink, fontSize: 32, fontWeight: '800' }, fieldLabel: { fontSize: 9, color: c.muted, fontWeight: '700', letterSpacing: 0.9, marginTop: 6 }, input: { padding: 15, borderWidth: 1, borderColor: '#D9DFD2', borderRadius: 13, minHeight: 50, fontSize: 14, color: c.ink, backgroundColor: c.surface }, errorText: { color: '#B62E10', fontSize: 12 },
  trackingHero: { alignItems: 'center', paddingVertical: 15, gap: 12 }, detailRow: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 12, borderBottomWidth: 1, borderColor: c.line }, detailLabel: { color: c.muted, fontSize: 11, marginBottom: 4 }, detailValue: { color: c.ink, fontSize: 14, fontWeight: '600' },
});
