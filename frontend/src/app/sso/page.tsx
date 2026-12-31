'use client'

import { Suspense, useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import api from '@/lib/api'

function SsoContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [error, setError] = useState('')

  useEffect(() => {
    const token = searchParams.get('token')
    if (!token) {
      setError('Missing sign-in token.')
      return
    }
    api
      .post('/auth/sso', { token })
      .then((res) => {
        localStorage.setItem('accessToken', res.data.accessToken)
        localStorage.setItem('refreshToken', res.data.refreshToken)
        localStorage.setItem('user', JSON.stringify(res.data.user))
        router.replace('/dashboard')
      })
      .catch((err) => {
        setError(
          err.response?.data?.message ||
            'This sign-in link is invalid or has expired. Please log in normally.',
        )
      })
  }, [searchParams, router])

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      {error ? (
        <div className="bg-white rounded-lg shadow p-8 max-w-md w-full text-center">
          <h1 className="text-lg font-semibold text-gray-900 mb-2">Sign-in failed</h1>
          <p className="text-sm text-gray-600 mb-4">{error}</p>
          <Link href="/auth/login" className="text-sm text-blue-600 hover:underline font-medium">
            Go to login
          </Link>
        </div>
      ) : (
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4" />
          <p className="text-sm text-gray-600">Signing you in to SchoolFees…</p>
        </div>
      )}
    </div>
  )
}

export default function SsoPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-gray-50">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600" />
        </div>
      }
    >
      <SsoContent />
    </Suspense>
  )
}
