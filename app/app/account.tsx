import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { auth, emptyAddress, request, showError, type AddressProfile } from '../src/api';
import { AddressFields } from '../src/components/address-fields';
import { Button, Field, IconLabel, Loading, Note, Segments, Type } from '../src/components/ui';
import { common } from '../src/theme';

export default function AccountScreen() {
  const router = useRouter();
  const { next, plate, quantity, edit, view, tab } = useLocalSearchParams<{ next?: string; plate?: string; quantity?: string; edit?: string; view?: string; tab?: string }>();
  const session = auth.useSession();
  const actor = session.data?.user.id;
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [accountType, setAccountType] = useState<'individual' | 'restaurant'>('individual');
  const [restaurantName, setRestaurantName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [address, setAddress] = useState(emptyAddress);
  const [loaded, setLoaded] = useState<{ actor: string; profile: AddressProfile | null }>();
  const [editAddress, setEditAddress] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [reload, setReload] = useState(0);
  const profile = loaded?.actor === actor ? loaded?.profile : undefined;

  useEffect(() => {
    if (!actor) return;
    const controller = new AbortController();
    void request<AddressProfile | null>('/profile', { signal: controller.signal }).then((value) => {
      if (!controller.signal.aborted) {
        setLoaded({ actor, profile: value });
        setAddress(value?.address ?? emptyAddress);
      }
    }).catch((err) => { if (!controller.signal.aborted) setError(showError(err)); });
    return () => controller.abort();
  }, [actor, reload]);

  function continueTo() {
    if (plate && /^[0-9a-f-]{36}$/i.test(plate)) router.replace({ pathname: '/plate/[id]', params: { id: plate, quantity, view } });
    else if (next === 'offer') router.replace({ pathname: '/offer', params: { id: edit } });
    else if (next === 'activity') router.replace({ pathname: '/activity', params: { tab } });
    else router.replace('/');
  }

  async function submit() {
    if (busy) return;
    setError('');
    setBusy(true);
    try {
      const credentials = { email: email.trim().toLowerCase(), password };
      if (mode === 'register') {
        await request('/register', { method: 'POST', body: JSON.stringify({
          ...credentials, name, address, restaurantName: accountType === 'restaurant' ? restaurantName : undefined,
        }) });
      }
      const result = await auth.signIn.email(credentials);
      if (result.error) throw new Error(result.error.message ?? 'Sign-in failed.');
      const value = await request<AddressProfile | null>('/profile');
      if (value || next === 'activity' || (!next && !plate)) continueTo();
    } catch (err) {
      setError(showError(err));
    } finally {
      setBusy(false);
    }
  }

  async function saveAddress() {
    if (busy || !actor) return;
    setBusy(true); setError('');
    try {
      const value = await request<AddressProfile>('/profile/address', { method: 'PUT', body: JSON.stringify({ address }) });
      setLoaded({ actor, profile: value });
      setAddress(value.address);
      setEditAddress(false);
      if (next || plate) continueTo();
    } catch (err) {
      setError(showError(err));
    } finally {
      setBusy(false);
    }
  }

  return <ScrollView showsVerticalScrollIndicator={false} style={common.page} contentContainerStyle={common.content} keyboardShouldPersistTaps="handled">
    <View><IconLabel icon="person-outline" variant="title">{actor ? 'Your account' : 'Welcome to Iftar Plate'}</IconLabel>
      <Type variant="small">{session.data?.user.email ?? 'Sign in to reserve an iftar or offer a plate.'}</Type></View>
    {session.isPending ? <Loading /> : actor ? <>
      <Type variant="sub">{session.data?.user.name}</Type>
      {profile?.restaurantName ? <IconLabel icon="storefront-outline">{profile.restaurantName} · Restaurant account</IconLabel> : null}
      {profile === undefined ? error ? <Button icon="refresh-outline" label="Reload address" tone="outline" onPress={() => { setError(''); setReload((value) => value + 1); }} /> : <Loading /> : null}
      {profile === null || (profile && editAddress) ? <>
        <IconLabel icon="location-outline" variant="sub">{profile ? 'Update your address' : 'Add your US address'}</IconLabel>
        <AddressFields address={address} onChange={setAddress} />
        <Note icon="lock-closed-outline">We check your street address with the US Census Geocoder. Your saved address is private.</Note>
        <Button icon="checkmark-outline" label={busy ? 'Checking address…' : 'Save address'} onPress={() => { void saveAddress(); }} disabled={busy} />
      </> : null}
      {profile && !editAddress ? <>
        <IconLabel icon="location-outline">Saved address</IconLabel>
        <Type>{profile.address.street}{profile.address.unit ? `, ${profile.address.unit}` : ''}, {profile.address.city}, {profile.address.state} {profile.address.zip}</Type>
        <Button tone="outline" icon="create-outline" label="Edit address" onPress={() => { setError(''); setEditAddress(true); }} />
        <Button icon="arrow-forward-outline" label="Continue" onPress={continueTo} />
      </> : null}
      <Button tone="outline" icon="log-out-outline" label="Sign out" disabled={busy} onPress={() => {
        setBusy(true); setError('');
        void auth.signOut().then((result) => {
          if (result.error) throw new Error(result.error.message ?? 'Sign-out failed.');
          setLoaded(undefined); setAddress(emptyAddress); setEditAddress(false); router.replace('/');
        }).catch((err) => setError(showError(err))).finally(() => setBusy(false));
      }} />
    </> : <>
      <Segments options={[{ label: 'Sign in', value: 'login', icon: 'log-in-outline' }, { label: 'Create account', value: 'register', icon: 'person-add-outline' }]} value={mode} onChange={(value) => { setMode(value); setError(''); }} />
      {mode === 'register' ? <>
        <Type variant="label">Account type</Type>
        <Segments options={[{ label: 'Individual', value: 'individual', icon: 'person-outline' }, { label: 'Restaurant', value: 'restaurant', icon: 'storefront-outline' }]}
          value={accountType} onChange={setAccountType} />
        <Field icon="person-outline" label={accountType === 'restaurant' ? 'Your name' : 'Name'} value={name} onChangeText={setName} autoComplete="name" />
        {accountType === 'restaurant' ? <Field icon="storefront-outline" label="Restaurant name" value={restaurantName} onChangeText={setRestaurantName}
          autoComplete="organization" maxLength={100} /> : null}
      </> : null}
      <Field icon="mail-outline" label="Email" value={email} onChangeText={setEmail} autoCapitalize="none" autoComplete="email" keyboardType="email-address" />
      <Field icon="lock-closed-outline" label="Password" value={password} onChangeText={setPassword} secureTextEntry autoComplete={mode === 'register' ? 'new-password' : 'current-password'} />
      {mode === 'register' ? <>
        <IconLabel icon="location-outline" variant="sub">{accountType === 'restaurant' ? 'Restaurant street address' : 'US street address'}</IconLabel>
        <AddressFields address={address} onChange={setAddress} />
        <Note icon="lock-closed-outline">A street address is required to offer or reserve plates. The US Census Geocoder checks the address, and your registration address stays private.</Note>
      </> : null}
      <Button icon={mode === 'register' ? 'person-add-outline' : 'log-in-outline'}
        label={busy ? 'Please wait…' : mode === 'register' ? 'Create account' : 'Sign in'} disabled={busy} onPress={() => { void submit(); }} />
    </>}
    {error ? <Note error>{error}</Note> : null}
  </ScrollView>;
}
