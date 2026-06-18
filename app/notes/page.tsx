import { redirect } from 'next/navigation'
import { createServerSupabase } from '@/lib/supabase-server'
import NotesApp from '@/components/NotesApp'

export default async function NotesPage() {
  const supabase = createServerSupabase()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/auth')

  const { data: notes } = await supabase
    .from('notes')
    .select('*')
    .order('updated_at', { ascending: false })

  return <NotesApp user={user} initialNotes={notes ?? []} />
}
