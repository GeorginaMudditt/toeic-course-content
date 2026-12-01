import { NextAuthOptions } from 'next-auth'
import CredentialsProvider from 'next-auth/providers/credentials'
import { supabaseServer } from './supabase'
import bcrypt from 'bcryptjs'

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: 'Credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
        product: { label: 'Product', type: 'text' },
      },
      async authorize(credentials) {
        try {
          if (!credentials?.email || !credentials?.password) {
            console.log('Authorize: Missing credentials')
            return null
          }

          console.log('Authorize: Attempting to find user:', credentials.email)

          const typedEmail = credentials.email.trim()
          const loweredEmail = typedEmail.toLowerCase()
          const emails = typedEmail === loweredEmail ? [typedEmail] : [typedEmail, loweredEmail]
          let users: Array<{
            id: string
            email: string
            password: string
            name: string
            role: string
            avatar: string | null
          }> | null = null
          let error: { message?: string } | null = null
          for (const email of emails) {
            const result = await supabaseServer
              .from('User')
              .select('id, email, password, name, role, avatar')
              .eq('email', email)
            users = result.data
            error = result.error
            if (error || (users && users.length > 0)) break
          }

          if (error) {
            console.error('Authorize: Supabase error:', error)
            return null
          }

          if (!users || users.length === 0) {
            console.log('Authorize: User not found')
            return null
          }

          const pronunciation = credentials.product === 'pronunciation'
          const user = pronunciation
            ? users.find((item) => item.role === 'LEARNER')
            : users.find((item) => item.role !== 'LEARNER') || users[0]

          if (!user) {
            console.log('Authorize: No account for this sign-in page')
            return null
          }
          console.log('Authorize: User found, checking password')
          
          const isPasswordValid = await bcrypt.compare(
            credentials.password,
            user.password
          )

          if (!isPasswordValid) {
            console.log('Authorize: Invalid password')
            return null
          }

          console.log('Authorize: Authentication successful')
          
          // Update lastSeenAt timestamp
          await supabaseServer
            .from('User')
            .update({ lastSeenAt: new Date().toISOString() })
            .eq('id', user.id)
          
          return {
            id: user.id,
            email: user.email,
            name: user.name,
            role: user.role,
            avatar: user.avatar,
          }
        } catch (error) {
          console.error('Authorize error:', error)
          return null
        }
      }
    })
  ],
  callbacks: {
    async jwt({ token, user, trigger, session }) {
      try {
        // Initial sign in
        if (user) {
          if (user.role) token.role = user.role
          if (user.id) token.id = user.id
          if (user.avatar !== undefined) token.avatar = user.avatar
          if (user.role === 'GUARDIAN') {
            token.activeChildId = null
            token.activeChildName = null
          }
        }
        
        // Handle session updates (e.g., when avatar is changed)
        if (trigger === 'update' && session) {
          if (session.avatar !== undefined) {
            token.avatar = session.avatar
          }
          if (session.activeChildId !== undefined) {
            token.activeChildId = session.activeChildId
          }
          if (session.activeChildName !== undefined) {
            token.activeChildName = session.activeChildName
          }
        }
        
        return token
      } catch (error) {
        console.error('JWT callback error:', error)
        return token
      }
    },
    async session({ session, token }) {
      try {
        if (session?.user && token) {
          if (token.role) session.user.role = token.role as string
          if (token.id) session.user.id = token.id as string
          if (token.avatar !== undefined) session.user.avatar = token.avatar as string | null
          if (token.activeChildId !== undefined) {
            session.user.activeChildId = token.activeChildId as string | null
          }
          if (token.activeChildName !== undefined) {
            session.user.activeChildName = token.activeChildName as string | null
          }
        }
        return session
      } catch (error) {
        console.error('Session callback error:', error)
        return session
      }
    }
  },
  pages: {
    signIn: '/login',
  },
  session: {
    strategy: 'jwt',
  },
  secret: process.env.NEXTAUTH_SECRET,
  debug: true, // Enable debug in production to see what's happening
}

