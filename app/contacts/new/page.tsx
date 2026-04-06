import { ContactForm } from '@/components/contacts/ContactForm'

export default function NewContactPage() {
  return (
    <div className="pt-6">
      <h1 className="text-xl font-bold text-slate-100 mb-6">New Contact</h1>
      <ContactForm />
    </div>
  )
}
