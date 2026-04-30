import { useState } from 'react'
import {
  validateEmail,
  validatePassword,
  validateName,
  validatePhone,
} from '../../utils/authValidation'
import { checkEmailTypo } from './emailTypos'

export interface RegistrationFormData {
  email: string
  password: string
  first_name: string
  last_name: string
  phone: string
  address: string
}

export type RegistrationFieldName = keyof RegistrationFormData
export const STEP1_FIELDS: RegistrationFieldName[] = [
  'first_name',
  'last_name',
  'email',
  'password',
]

export function validateField(
  fieldName: RegistrationFieldName,
  value: string,
): string | undefined {
  let result: { isValid: boolean; error?: string }
  switch (fieldName) {
    case 'first_name':
      result = validateName(value, 'first')
      break
    case 'last_name':
      result = validateName(value, 'last')
      break
    case 'email':
      result = validateEmail(value)
      break
    case 'password':
      result = validatePassword(value)
      break
    case 'phone':
      result = validatePhone(value)
      break
    default:
      return undefined
  }
  return result.isValid ? undefined : result.error
}

export function useRegistrationForm() {
  const [formData, setFormData] = useState<RegistrationFormData>({
    email: '',
    password: '',
    first_name: '',
    last_name: '',
    phone: '',
    address: '',
  })

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [touchedFields, setTouchedFields] = useState<Record<string, boolean>>({})
  const [validFields, setValidFields] = useState<Record<string, boolean>>({})
  const [emailSuggestion, setEmailSuggestion] = useState<string | null>(null)

  const updateError = (fieldName: string, error: string | undefined) => {
    setFieldErrors(prev => {
      if (error) return { ...prev, [fieldName]: error }
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { [fieldName]: _, ...rest } = prev
      return rest
    })
  }

  const handleBlur = (fieldName: string) => {
    setTouchedFields(prev => ({ ...prev, [fieldName]: true }))
    const value = formData[fieldName as RegistrationFieldName]
    const error = validateField(fieldName as RegistrationFieldName, value)

    updateError(fieldName, error)
    setValidFields(prev => ({ ...prev, [fieldName]: !error && value.length > 0 }))

    if (fieldName === 'email' && !error) {
      setEmailSuggestion(checkEmailTypo(value))
    }
  }

  const handleChange = (fieldName: string, value: string) => {
    setFormData(prev => ({ ...prev, [fieldName]: value }))

    if (fieldName === 'email') setEmailSuggestion(null)

    if (touchedFields[fieldName]) {
      const error = validateField(fieldName as RegistrationFieldName, value)
      updateError(fieldName, error)
      setValidFields(prev => ({ ...prev, [fieldName]: !error && value.length > 0 }))
    }
  }

  const acceptEmailSuggestion = () => {
    if (!emailSuggestion) return
    setFormData(prev => ({ ...prev, email: emailSuggestion }))
    setEmailSuggestion(null)
    setValidFields(prev => ({ ...prev, email: true }))
  }

  const validateStep1 = (): Record<string, string> => {
    const errors: Record<string, string> = {}
    const touched: Record<string, boolean> = {}
    for (const field of STEP1_FIELDS) {
      touched[field] = true
      const err = validateField(field, formData[field])
      if (err) errors[field] = err
    }
    setTouchedFields(prev => ({ ...prev, ...touched }))
    if (Object.keys(errors).length > 0) {
      setFieldErrors(prev => ({ ...prev, ...errors }))
    }
    return errors
  }

  const markAllStep1Touched = () => {
    setTouchedFields(prev => ({
      ...prev,
      first_name: true,
      last_name: true,
      email: true,
      password: true,
    }))
  }

  const getFieldClassName = (fieldName: string, baseClass: string = '') => {
    const hasError = fieldErrors[fieldName] && touchedFields[fieldName]
    const isValid = validFields[fieldName] && touchedFields[fieldName]

    if (hasError) return `${baseClass} border-red-500 dark:border-red-500`
    if (isValid) return `${baseClass} border-green-500 dark:border-green-500`
    return `${baseClass} border-lsc-border dark:border-earth-700`
  }

  return {
    formData,
    setFormData,
    fieldErrors,
    setFieldErrors,
    touchedFields,
    validFields,
    emailSuggestion,
    handleChange,
    handleBlur,
    acceptEmailSuggestion,
    validateStep1,
    markAllStep1Touched,
    getFieldClassName,
  }
}

export type RegistrationForm = ReturnType<typeof useRegistrationForm>
