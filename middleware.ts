import { withAuth } from 'next-auth/middleware'
import { NextResponse } from 'next/server'

export default withAuth(
  function middleware(req) {
    const token = req.nextauth.token
    const isTeacher = token?.role === 'TEACHER'
    const isStudent = token?.role === 'STUDENT'
    const isGuardian = token?.role === 'GUARDIAN'
    const isLearner = token?.role === 'LEARNER'
    const path = req.nextUrl.pathname
    const viewAs = req.nextUrl.searchParams.get('viewAs')
    const activeChildId = token?.activeChildId as string | null | undefined

    if (path.startsWith('/pronunciation')) {
      if (
        path === '/pronunciation/login' ||
        path === '/pronunciation/start' ||
        path === '/pronunciation/forgot-password'
      ) {
        return NextResponse.next()
      }
      if (!token) return NextResponse.redirect(new URL('/pronunciation/login', req.url))
      if (isLearner || isTeacher) return NextResponse.next()
      if (isStudent) return NextResponse.redirect(new URL('/student/dashboard', req.url))
      if (isGuardian) return NextResponse.redirect(new URL('/family', req.url))
      return NextResponse.redirect(new URL('/pronunciation/login', req.url))
    }

    if (path.startsWith('/teacher') && !isTeacher) {
      if (isLearner) return NextResponse.redirect(new URL('/pronunciation', req.url))
      return NextResponse.redirect(new URL('/login', req.url))
    }

    if (path.startsWith('/family')) {
      if (isLearner) return NextResponse.redirect(new URL('/pronunciation', req.url))
      if (!isGuardian) {
        return NextResponse.redirect(new URL('/login', req.url))
      }
      return NextResponse.next()
    }

    if (path.startsWith('/student')) {
      if (isLearner) return NextResponse.redirect(new URL('/pronunciation', req.url))

      if (isTeacher && (viewAs || path.startsWith('/student/english-outside-class'))) {
        return NextResponse.next()
      }

      if (isStudent) {
        return NextResponse.next()
      }

      if (isGuardian) {
        const isVocabularyRoute = path.startsWith('/student/vocabulary')
        if (!isVocabularyRoute) {
          return NextResponse.redirect(new URL('/family', req.url))
        }
        if (!activeChildId) {
          return NextResponse.redirect(new URL('/family', req.url))
        }
        return NextResponse.next()
      }

      return NextResponse.redirect(new URL('/login', req.url))
    }

    return NextResponse.next()
  },
  {
    callbacks: {
      authorized: ({ token, req }) => {
        if (req.nextUrl.pathname.startsWith('/pronunciation')) return true
        return !!token
      },
    },
  }
)

export const config = {
  matcher: ['/teacher/:path*', '/student/:path*', '/family', '/family/:path*', '/pronunciation', '/pronunciation/:path*'],
}
