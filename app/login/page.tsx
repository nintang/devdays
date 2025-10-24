"use client"

import { SignInPage } from "@/components/ui/sign-in"
import { useAuth } from "@/lib/contexts/auth-context"
import { useRouter } from "next/navigation"
import { useEffect } from "react"
import { toast } from "sonner"

export default function LoginPage() {
  const { login, isAuthenticated, user, isLoading } = useAuth()
  const router = useRouter()

  // Redirect if already authenticated
  useEffect(() => {
    if (!isLoading && isAuthenticated && user) {
      if (user.role === 'company') {
        router.push('/compliance')
      } else if (user.role === 'regulator') {
        router.push('/regulator-dashboard')
      } else {
        router.push('/dashboard')
      }
    }
  }, [isAuthenticated, user, isLoading, router])

  const handleSignIn = async (e: React.FormEvent<HTMLFormElement>, userType: 'public' | 'company' | 'regulator') => {
    e.preventDefault()
    
    const formData = new FormData(e.currentTarget)
    const email = formData.get('email') as string
    const password = formData.get('password') as string

    if (!email || !password) {
      toast.error('Please fill in all fields')
      return
    }

    const success = await login(email, password, userType)
    
    if (success) {
      toast.success('Login successful!')
      // Redirect will happen automatically via useEffect
    } else {
      toast.error('Invalid credentials. Please check your email, password, and access type.')
    }
  }

  const handleGoogleSignIn = () => {
    toast.info('Google sign-in not implemented yet')
  }

  const handleResetPassword = () => {
    toast.info('Password reset not implemented yet')
  }

  const handleCreateAccount = () => {
    toast.info('Account creation not implemented yet')
  }

  // Show loading state while checking authentication
  if (isLoading) {
    return (
      <div className="h-[100dvh] flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    )
  }

  return (
    <SignInPage
      title={<span className="font-light text-foreground tracking-tighter">Welcome to Vera</span>}
      description="Your AI Verification,  Emissions Reporting & Accountability Platform for Louisiana"
      heroImageSrc="/hero.webp"
      onSignIn={handleSignIn}
      onGoogleSignIn={handleGoogleSignIn}
      onResetPassword={handleResetPassword}
      onCreateAccount={handleCreateAccount}
    />
  )
}
