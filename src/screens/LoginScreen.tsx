import React, { useEffect, useState } from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { loadAccountPasswords } from '../services/storage';

export type UserRole = 'admin' | 'user';

interface LoginScreenProps {
  onLogin: (role: UserRole, username: string) => void;
}

const ACCOUNTS: Record<string, { password: string; role: UserRole }> = {
  admin: { password: 'admin123', role: 'admin' },
  user: { password: 'user123', role: 'user' },
};

export function LoginScreen({ onLogin }: LoginScreenProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [passwords, setPasswords] = useState<Record<string, string>>({
    admin: 'admin123',
    user: 'user123',
  });

  useEffect(() => {
    loadAccountPasswords().then(setPasswords);
  }, []);

  function handleSubmit() {
    const key = username.trim().toLowerCase();
    const account = ACCOUNTS[key];
    const expectedPassword = passwords[key] ?? account?.password;
    if (!account || expectedPassword !== password) {
      setError('Invalid username or password.');
      return;
    }
    setError('');
    onLogin(account.role, key);
  }

  function fillDemo(role: UserRole) {
    setUsername(role);
    setPassword(passwords[role] || (role === 'admin' ? 'admin123' : 'user123'));
    setError('');
  }

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.brand}>LEOPARDS SLIP GENERATOR</Text>
        <Text style={styles.title}>Sign In</Text>
        <Text style={styles.subtitle}>
          Enter your Admin or User credentials to continue
        </Text>

        {error ? <Text style={styles.error}>{error}</Text> : null}

        <Text style={styles.label}>Username</Text>
        <TextInput
          style={styles.input}
          value={username}
          onChangeText={setUsername}
          placeholder="admin or user"
          placeholderTextColor="#6e7681"
          autoCapitalize="none"
        />

        <Text style={styles.label}>Password</Text>
        <TextInput
          style={styles.input}
          value={password}
          onChangeText={setPassword}
          placeholder="••••••••"
          placeholderTextColor="#6e7681"
          secureTextEntry
        />

        <TouchableOpacity style={styles.loginBtn} onPress={handleSubmit}>
          <Text style={styles.loginBtnText}>Sign In</Text>
        </TouchableOpacity>

        <View style={styles.demoRow}>
          <TouchableOpacity
            style={styles.demoBtn}
            onPress={() => fillDemo('admin')}
          >
            <Text style={styles.demoBtnText}>Fill Admin</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.demoBtn}
            onPress={() => fillDemo('user')}
          >
            <Text style={styles.demoBtnText}>Fill User</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0d1117',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  card: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: '#161b22',
    borderRadius: 12,
    padding: 24,
    borderWidth: 1,
    borderColor: '#30363d',
  },
  brand: {
    fontSize: 11,
    fontWeight: '800',
    color: '#f59e0b',
    letterSpacing: 1,
    marginBottom: 6,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: '#f0f6fc',
  },
  subtitle: {
    fontSize: 13,
    color: '#8b949e',
    marginTop: 4,
    marginBottom: 18,
  },
  error: {
    backgroundColor: '#3d1c1c',
    color: '#f85149',
    padding: 10,
    borderRadius: 8,
    fontSize: 13,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#f85149',
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: '#c9d1d9',
    marginBottom: 6,
    marginTop: 8,
  },
  input: {
    backgroundColor: '#0d1117',
    borderWidth: 1,
    borderColor: '#30363d',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: '#f0f6fc',
  },
  loginBtn: {
    backgroundColor: '#f59e0b',
    paddingVertical: 13,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 18,
  },
  loginBtnText: {
    color: '#111',
    fontWeight: '800',
    fontSize: 15,
  },
  demoRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
  },
  demoBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 8,
    backgroundColor: '#21262d',
    borderWidth: 1,
    borderColor: '#30363d',
    alignItems: 'center',
  },
  demoBtnText: {
    color: '#8b949e',
    fontSize: 12,
    fontWeight: '700',
  },
});
