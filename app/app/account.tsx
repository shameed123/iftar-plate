import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { auth, browseView, emptyAddress, request, showError, type AddressProfile } from '../src/api';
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
  const [newEmail, setNewEmail] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [credentialNotice, setCredentialNotice] = useState('');
  const [address, setAddress] = useState(emptyAddress);
  const [loaded, setLoaded] = useState<{ actor: string; profile: AddressProfile | null }>();
  const [editing, setEditing] = useState<'address' | 'email' | 'password' | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [reload, setReload] = useState(0);
  const profile = loaded?.actor === actor ? loaded?.profile : undefined;
  const editAddress = editing === 'address';
  const editEmail = editing === 'email';
  const editPassword = editing === 'password';
  const editCredentials = editEmail || editPassword;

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
    if (plate && /^[0-9a-f-]{36}$/i.test(plate)) router.replace({ pathname: '/plate/[id]', params: { id: plate, quantity, view: view ? browseView(view) : undefined } });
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
      setEditing(null);
      if (next || plate) continueTo();
    } catch (err) {
      setError(showError(err));
    } finally {
      setBusy(false);
    }
  }

  function closeCredentialEdit() {
    setEditing(null); setNewEmail(''); setCurrentPassword(''); setNewPassword(''); setConfirmPassword(''); setError('');
  }

  function openCredentialEdit(field: 'email' | 'password') {
    setNewEmail(field === 'email' ? session.data?.user.email ?? '' : '');
    setCredentialNotice(''); setError(''); setEditing(field);
  }

  async function saveCredentials() {
    if (busy || !actor || !editCredentials) return;
    setError('');
    if (!currentPassword) { setError('Enter your current password.'); return; }
    if (editPassword && newPassword !== confirmPassword) { setError('The new passwords don’t match.'); return; }
    if (editPassword && (newPassword.length < 8 || newPassword.length > 128)) {
      setError('Use 8 to 128 characters for your new password.'); return;
    }
    setBusy(true);
    try {
      const result = editPassword
        ? await auth.changePassword({ currentPassword, newPassword, revokeOtherSessions: true })
        : await auth.$fetch<{ email: string }>('/update-account-email', { method: 'POST', body: { email: newEmail, password: currentPassword } });
      if (result.error) throw new Error(result.error.message ?? (editPassword ? 'Could not update your password.' : 'Could not update your email address.'));
      await session.refetch();
      closeCredentialEdit();
      setCredentialNotice(editPassword ? 'Password updated. Your other sessions were signed out.'
        : 'Email updated. Use your new email address next time you sign in.');
    } catch (err) {
      setError(showError(err));
    } finally {
      setBusy(false);
    }
  }

  return <ScrollView showsVerticalScrollIndicator={false} style={common.page} contentContainerStyle={common.content} keyboardShouldPersistTaps="handled">
    <View><IconLabel icon="person-outline" variant="title">{actor ? 'Your account' : 'Welcome to Iftar Plate'}</IconLabel>
      {!actor ? <Type variant="small">Sign in to reserve an iftar or offer a plate.</Type> : null}</View>
    {session.isPending ? <Loading /> : actor ? <>
      <Type variant="sub">{session.data?.user.name}</Type>
      {profile?.restaurantName ? <IconLabel icon="storefront-outline">{profile.restaurantName} · Restaurant account</IconLabel> : null}
      {editCredentials ? <>
        {editEmail ? <Field icon="mail-outline" label="New email address" value={newEmail} onChangeText={setNewEmail} autoCapitalize="none"
          autoComplete="email" keyboardType="email-address" maxLength={254} /> : <IconLabel icon="key-outline" variant="sub">Change password</IconLabel>}
        <Field icon="lock-closed-outline" label="Current password" value={currentPassword} onChangeText={setCurrentPassword}
          secureTextEntry autoComplete="current-password" />
        {editPassword ? <>
          <Field icon="lock-closed-outline" label="New password" value={newPassword} onChangeText={setNewPassword}
            secureTextEntry autoComplete="new-password" hint="Use at least eight characters." />
          <Field icon="lock-closed-outline" label="Confirm new password" value={confirmPassword} onChangeText={setConfirmPassword}
            secureTextEntry autoComplete="new-password" />
        </> : null}
        <Button icon="checkmark-outline" label={busy ? 'Saving…' : editPassword ? 'Save password' : 'Save email'}
          disabled={busy} onPress={() => { void saveCredentials(); }} />
        <Button label={editPassword ? 'Cancel password change' : 'Cancel email edit'} tone="outline" disabled={busy} onPress={closeCredentialEdit} />
      </> : <>
        <IconLabel icon="mail-outline">Email address</IconLabel>
        <Type>{session.data?.user.email}</Type>
        <Button icon="create-outline" label="Edit email" tone="outline" disabled={busy || editAddress} onPress={() => openCredentialEdit('email')} />
        <Button icon="key-outline" label="Change password" tone="outline" disabled={busy || editAddress} onPress={() => openCredentialEdit('password')} />
        {credentialNotice ? <Note icon="checkmark-circle-outline">{credentialNotice}</Note> : null}
      </>}
      {!editCredentials && profile === undefined ? error ? <Button icon="refresh-outline" label="Reload address" tone="outline" onPress={() => { setError(''); setReload((value) => value + 1); }} /> : <Loading /> : null}
      {!editCredentials && (profile === null || (profile && editAddress)) ? <>
        <IconLabel icon="location-outline" variant="sub">{profile ? 'Update your address' : 'Add your US address'}</IconLabel>
        <AddressFields address={address} onChange={setAddress} />
        <Note icon="lock-closed-outline">We check your street address with the US Census Geocoder. Your saved address is private.</Note>
        <Button icon="checkmark-outline" label={busy ? 'Checking address…' : 'Save address'} onPress={() => { void saveAddress(); }} disabled={busy} />
      </> : null}
      {profile && !editAddress && !editCredentials ? <>
        <IconLabel icon="location-outline">Saved address</IconLabel>
        <Type>{profile.address.street}{profile.address.unit ? `, ${profile.address.unit}` : ''}, {profile.address.city}, {profile.address.state} {profile.address.zip}</Type>
        <Button tone="outline" icon="create-outline" label="Edit address" disabled={busy} onPress={() => { setError(''); setEditing('address'); }} />
        <Button icon="arrow-forward-outline" label="Continue" onPress={continueTo} />
      </> : null}
      <Button tone="outline" icon="log-out-outline" label="Sign out" disabled={busy} onPress={() => {
        setBusy(true); setError('');
        void auth.signOut().then((result) => {
          if (result.error) throw new Error(result.error.message ?? 'Sign-out failed.');
          setLoaded(undefined); setAddress(emptyAddress); closeCredentialEdit(); setCredentialNotice(''); router.replace('/');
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
