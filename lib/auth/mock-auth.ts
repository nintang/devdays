export type UserRole = 'public' | 'company' | 'regulator'

interface User {
  email: string
  role: UserRole
}

// Hardcoded credentials for testing
const CREDENTIALS = {
  // Public access
  'public@test.com': { password: 'password123', role: 'public' as UserRole },
  
  // Regulator access
  'regulator@test.com': { password: 'password123', role: 'regulator' as UserRole },
  
  // Company access
  'company@test.com': { password: 'password123', role: 'company' as UserRole },
}

export function validateCredentials(
  email: string, 
  password: string, 
  userType: 'public' | 'company' | 'regulator'
): User | null {
  const credential = CREDENTIALS[email as keyof typeof CREDENTIALS]
  
  if (!credential) {
    return null
  }
  
  // Check if password matches and user type matches the credential's role
  if (credential.password === password && credential.role === userType) {
    return {
      email,
      role: credential.role,
    }
  }
  
  return null
}

export function getAllCredentials(): Record<string, { password: string; role: UserRole }> {
  return CREDENTIALS
}
