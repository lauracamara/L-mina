export const academicDemo = import.meta.env.VITE_ACADEMIC_DEMO !== 'false'

export function AcademicNotice() {
  return <p className="ln-academic-notice">
    <strong>Demonstração acadêmica.</strong> Use apenas dados fictícios.
  </p>
}
