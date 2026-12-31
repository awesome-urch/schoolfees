'use client'

import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { LogOut, Plus, Users, X, Edit, Trash2, Search } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import api from '@/lib/api'
import LiveClock from '@/components/LiveClock'

export default function ClassesManagementPage() {
  const router = useRouter()
  const [user, setUser] = useState<any>(null)
  const [schools, setSchools] = useState<any[]>([])
  const [selectedSchool, setSelectedSchool] = useState<string>('')
  const [classes, setClasses] = useState<any[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editingClass, setEditingClass] = useState<any>(null)
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    faculty: '',
    department: '',
  })

  const faculties = [...new Set(classes.map((c: any) => c.faculty).filter(Boolean))] as string[]
  const departments = [...new Set(classes.map((c: any) => c.department).filter(Boolean))] as string[]
  const hasFacultyOrDept = classes.some((c: any) => c.faculty || c.department)

  const filteredClasses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return classes
    return classes.filter((c: any) =>
      [c.name, c.description, c.faculty, c.department]
        .filter(Boolean)
        .some((v: string) => v.toLowerCase().includes(q)),
    )
  }, [classes, searchQuery])

  // Group classes into sections by level — a trailing arm letter is stripped
  // so JSS1C/JSS1D/JSS1R all sit under "JSS1". When no level contains more
  // than one class, fall back to faculty then shared description tags.
  const classGroups = useMemo(() => {
    const natural = (a: string, b: string) =>
      (a || '').localeCompare(b || '', undefined, { numeric: true, sensitivity: 'base' })

    const levelOf = (name: string) => {
      const m = (name || '').trim().match(/^(.*\d)\s*[A-Za-z]$/)
      return m ? m[1].trim() : (name || '').trim()
    }

    const levelCount = new Map<string, number>()
    filteredClasses.forEach((c: any) => {
      const l = levelOf(c.name)
      levelCount.set(l, (levelCount.get(l) || 0) + 1)
    })
    const useLevelGroups = [...levelCount.values()].some((n) => n > 1)

    const descCount = new Map<string, number>()
    filteredClasses.forEach((c: any) => {
      const d = (c.description || '').trim()
      if (d) descCount.set(d, (descCount.get(d) || 0) + 1)
    })

    const groupKey = (c: any): string => {
      if (useLevelGroups) return levelOf(c.name)
      if ((c.faculty || '').trim()) return c.faculty.trim()
      const d = (c.description || '').trim()
      if (d && (descCount.get(d) || 0) > 1) return d
      return ''
    }

    const map = new Map<string, any[]>()
    filteredClasses.forEach((c: any) => {
      const g = groupKey(c)
      if (!map.has(g)) map.set(g, [])
      map.get(g)!.push(c)
    })

    return [...map.entries()]
      .map(([label, list]) => ({
        label,
        list: list.sort((a, b) => natural(a.name, b.name)),
      }))
      .sort((a, b) =>
        a.label === '' ? 1 : b.label === '' ? -1 : natural(a.label, b.label),
      )
  }, [filteredClasses])

  useEffect(() => {
    const userData = localStorage.getItem('user')
    if (!userData) {
      router.push('/auth/login')
      return
    }

    const parsedUser = JSON.parse(userData)
    setUser(parsedUser)
    fetchSchools()
  }, [router])

  const fetchSchools = async () => {
    try {
      const response = await api.get('/schools')
      setSchools(response.data)
      if (response.data.length > 0) {
        setSelectedSchool(response.data[0].id.toString())
        fetchClasses(response.data[0].id)
      }
    } catch (error) {
      console.error('Failed to fetch schools:', error)
    } finally {
      setLoading(false)
    }
  }

  const fetchClasses = async (schoolId: number) => {
    try {
      const response = await api.get(`/classes/school/${schoolId}`)
      setClasses(response.data)
    } catch (error) {
      console.error('Failed to fetch classes:', error)
    }
  }

  const handleSchoolChange = (schoolId: string) => {
    setSelectedSchool(schoolId)
    fetchClasses(parseInt(schoolId))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      if (editingClass) {
        await api.patch(`/classes/${editingClass.id}/school/${selectedSchool}`, {
          name: formData.name,
          description: formData.description,
          faculty: formData.faculty || null,
          department: formData.department || null,
        })
        alert('Class updated successfully!')
      } else {
        await api.post('/classes', {
          ...formData,
          faculty: formData.faculty || null,
          department: formData.department || null,
          schoolId: parseInt(selectedSchool),
        })
        alert('Class created successfully!')
      }
      setShowModal(false)
      resetForm()
      fetchClasses(parseInt(selectedSchool))
    } catch (error: any) {
      alert(error.response?.data?.message || 'Operation failed')
    } finally {
      setLoading(false)
    }
  }

  const handleEdit = (cls: any) => {
    setEditingClass(cls)
    setFormData({
      name: cls.name,
      description: cls.description || '',
      faculty: cls.faculty || '',
      department: cls.department || '',
    })
    setShowModal(true)
  }

  const handleDelete = async (classId: number) => {
    if (!confirm('Are you sure you want to delete this class? Students in this class will have their class unassigned.')) return

    try {
      await api.delete(`/classes/${classId}/school/${selectedSchool}`)
      alert('Class deleted successfully!')
      fetchClasses(parseInt(selectedSchool))
    } catch (error: any) {
      alert(error.response?.data?.message || 'Delete failed')
    }
  }

  const resetForm = () => {
    setFormData({
      name: '',
      description: '',
      faculty: '',
      department: '',
    })
    setEditingClass(null)
  }

  const openSchoolPortal = async () => {
    try {
      const res = await api.post('/auth/cross-login-link')
      window.open(res.data.url, '_blank', 'noopener,noreferrer')
    } catch {
      window.open('https://school-portal.com.ng/login', '_blank', 'noopener,noreferrer')
    }
  }

  const handleLogout = () => {
    localStorage.removeItem('accessToken')
    localStorage.removeItem('refreshToken')
    localStorage.removeItem('user')
    router.push('/auth/login')
  }

  if (loading && schools.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <Link href="/dashboard" className="flex items-center space-x-2">
              <img src="/icons/icon-nav.png" alt="SchoolFees" className="h-9 w-auto rounded-md" />
              <span className="text-2xl font-extrabold"><span className="text-blue-600">School</span><span className="text-orange-500">Fees</span></span>
            </Link>
            <div className="flex items-center space-x-4">
              <button
                onClick={openSchoolPortal}
                className="text-sm font-medium text-indigo-600 hover:text-indigo-800 hover:underline"
              >
                School Portal ↗
              </button>
              <LiveClock />
              <span className="text-sm text-gray-600">{user?.fullName}</span>
              <Button variant="outline" size="sm" onClick={handleLogout}>
                <LogOut className="h-4 w-4 mr-2" />
                Logout
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Navigation */}
      <nav className="bg-white border-b">
        <div className="container mx-auto px-4">
          <div className="flex space-x-8">
            <Link href="/dashboard" className="py-4 px-2 border-b-2 border-transparent text-gray-600 hover:text-gray-900">
              Dashboard
            </Link>
            <Link href="/dashboard/schools" className="py-4 px-2 border-b-2 border-transparent text-gray-600 hover:text-gray-900">
              Schools
            </Link>
            <Link href="/dashboard/sessions" className="py-4 px-2 border-b-2 border-transparent text-gray-600 hover:text-gray-900 hover:border-gray-300">
              Sessions
            </Link>
            <Link href="/dashboard/students" className="py-4 px-2 border-b-2 border-transparent text-gray-600 hover:text-gray-900">
              Students
            </Link>
            <Link href="/dashboard/academics" className="py-4 px-2 border-b-2 border-blue-600 text-blue-600 font-medium">
              Academics
            </Link>
            <Link href="/dashboard/fees" className="py-4 px-2 border-b-2 border-transparent text-gray-600 hover:text-gray-900">
              Fees
            </Link>
            <Link href="/dashboard/payments" className="py-4 px-2 border-b-2 border-transparent text-gray-600 hover:text-gray-900">
              Payments
            </Link>
            <Link href="/dashboard/accounts" className="py-4 px-2 border-b-2 border-transparent text-gray-600 hover:text-gray-900">
              Accounts
            </Link>
            <Link href="/dashboard/settings" className="py-4 px-2 border-b-2 border-transparent text-gray-600 hover:text-gray-900">
              Settings
            </Link>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Academics</h1>
            <p className="text-gray-600">Manage classes, levels, faculties and departments — JSS/SS classes for secondary schools, levels for universities</p>
          </div>
          <Button onClick={() => { resetForm(); setShowModal(true); }}>
            <Plus className="h-4 w-4 mr-2" />
            Add Class
          </Button>
        </div>

        {/* School Selector */}
        {schools.length > 0 && (
          <div className="bg-white rounded-lg shadow p-6 mb-6">
            <Label htmlFor="schoolSelect">Select School</Label>
            <select
              id="schoolSelect"
              value={selectedSchool}
              onChange={(e) => handleSchoolChange(e.target.value)}
              className="mt-2 flex h-10 w-full max-w-md rounded-md border border-input bg-background px-3 py-2 text-sm"
            >
              {schools.map((school) => (
                <option key={school.id} value={school.id}>
                  {school.name}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Search */}
        {classes.length > 0 && (
          <div className="mb-6">
            <div className="relative max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search classes... (e.g. JSS1, Campus 2)"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
              />
            </div>
          </div>
        )}

        {/* Classes — grouped into labeled sections */}
        {classes.length === 0 ? (
          <div className="bg-white rounded-lg shadow p-12 text-center">
            <Users className="h-16 w-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">No Classes Yet</h3>
            <p className="text-gray-600 mb-4">Create classes like JSS1, SS2 (or 100 Level, 200 Level with Faculty/Department for universities).</p>
            <Button onClick={() => { resetForm(); setShowModal(true); }}>
              <Plus className="h-4 w-4 mr-2" />
              Add Class
            </Button>
          </div>
        ) : filteredClasses.length === 0 ? (
          <div className="bg-white rounded-lg shadow p-12 text-center">
            <Search className="h-16 w-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">No Matches</h3>
            <p className="text-gray-600">No classes match "{searchQuery}".</p>
          </div>
        ) : (
          <div className="space-y-6">
            {classGroups.map((group) => (
              <div key={group.label || 'classes'} className="bg-white rounded-lg shadow overflow-hidden">
                <div className="flex items-center justify-between px-5 py-3 border-b bg-gray-50">
                  <h2 className="text-sm font-semibold text-gray-800">
                    {group.label || 'Classes'}
                  </h2>
                  <span className="text-xs font-medium text-gray-500">
                    {group.list.length} {group.list.length === 1 ? 'class' : 'classes'}
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead>
                      <tr className="bg-white">
                        <th className="px-5 py-2.5 text-left text-xs font-medium text-gray-500 uppercase">Class</th>
                        {hasFacultyOrDept && (
                          <th className="px-5 py-2.5 text-left text-xs font-medium text-gray-500 uppercase">Faculty / Department</th>
                        )}
                        <th className="px-5 py-2.5 text-left text-xs font-medium text-gray-500 uppercase">Description</th>
                        <th className="px-5 py-2.5 text-left text-xs font-medium text-gray-500 uppercase">Created</th>
                        <th className="px-5 py-2.5 text-right text-xs font-medium text-gray-500 uppercase">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {group.list.map((cls) => (
                        <tr key={cls.id} className="hover:bg-gray-50">
                          <td className="px-5 py-3 text-sm font-semibold text-gray-900 whitespace-nowrap">
                            {cls.name}
                          </td>
                          {hasFacultyOrDept && (
                            <td className="px-5 py-3">
                              <div className="flex flex-wrap gap-1">
                                {cls.faculty && (
                                  <span className="px-2 py-0.5 text-xs font-medium rounded-full bg-indigo-100 text-indigo-800">{cls.faculty}</span>
                                )}
                                {cls.department && (
                                  <span className="px-2 py-0.5 text-xs font-medium rounded-full bg-teal-100 text-teal-800">{cls.department}</span>
                                )}
                                {!cls.faculty && !cls.department && (
                                  <span className="text-sm text-gray-400">—</span>
                                )}
                              </div>
                            </td>
                          )}
                          <td className="px-5 py-3 text-sm text-gray-600">
                            {cls.description || <span className="text-gray-400">—</span>}
                          </td>
                          <td className="px-5 py-3 text-xs text-gray-500 whitespace-nowrap">
                            {new Date(cls.createdAt).toLocaleDateString()}
                          </td>
                          <td className="px-5 py-3 whitespace-nowrap text-right">
                            <div className="inline-flex gap-2">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleEdit(cls)}
                              >
                                <Edit className="h-4 w-4 mr-1" />
                                Edit
                              </Button>
                              <Button
                                size="sm"
                                variant="destructive"
                                onClick={() => handleDelete(cls.id)}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-md w-full">
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold text-gray-900">{editingClass ? 'Edit Class' : 'Add New Class'}</h2>
                <button onClick={() => { setShowModal(false); resetForm(); }} className="text-gray-400 hover:text-gray-600">
                  <X className="h-6 w-6" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <Label htmlFor="name">Class Name *</Label>
                  <Input
                    id="name"
                    placeholder="e.g., JSS 1, SS 2, Primary 3, 100 Level, HND 1"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    The class/level itself — e.g., "100 Level", "ND 1", or "HND 2" for universities
                  </p>
                </div>

                <div>
                  <Label htmlFor="faculty">Faculty <span className="text-gray-400 font-normal">(universities — optional)</span></Label>
                  <Input
                    id="faculty"
                    list="faculty-list"
                    placeholder="e.g., Faculty of Sciences"
                    value={formData.faculty}
                    onChange={(e) => setFormData({ ...formData, faculty: e.target.value })}
                  />
                  <datalist id="faculty-list">
                    {faculties.map((f) => <option key={f} value={f} />)}
                  </datalist>
                </div>

                <div>
                  <Label htmlFor="department">Department <span className="text-gray-400 font-normal">(optional)</span></Label>
                  <Input
                    id="department"
                    list="department-list"
                    placeholder="e.g., Computer Science"
                    value={formData.department}
                    onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                  />
                  <datalist id="department-list">
                    {departments.map((d) => <option key={d} value={d} />)}
                  </datalist>
                </div>

                <div>
                  <Label htmlFor="description">Description</Label>
                  <textarea
                    id="description"
                    rows={3}
                    placeholder="Optional description"
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  />
                </div>

                <div className="flex gap-4 pt-4">
                  <Button type="button" variant="outline" className="flex-1" onClick={() => { setShowModal(false); resetForm(); }}>
                    Cancel
                  </Button>
                  <Button type="submit" className="flex-1" disabled={loading}>
                    {loading ? 'Saving...' : (editingClass ? 'Update Class' : 'Create Class')}
                  </Button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
