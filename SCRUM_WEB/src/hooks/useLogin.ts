import { useEffect, useState } from 'react'
import type { SyntheticEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { AuthServiceError, authService } from '../services/auth.service'

export const useLogin = () => {
  const navigate = useNavigate()
  const [userName, setUserName] = useState('')
  const [password, setPassword] = useState('')
  const [isPasswordVisible, setIsPasswordVisible] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [toastMessage, setToastMessage] = useState('')
  const [userNameError, setUserNameError] = useState('')
  const [passwordError, setPasswordError] = useState('')

  useEffect(() => {
    if (!toastMessage) return

    const timeoutId = window.setTimeout(() => setToastMessage(''), 4000)
    return () => window.clearTimeout(timeoutId)
  }, [toastMessage])

  const handleUserNameChange = (value: string): void => {
    setUserName(value)
    if (userNameError) setUserNameError('')
  }

  const handlePasswordChange = (value: string): void => {
    setPassword(value)
    if (passwordError) setPasswordError('')
  }

  const handleSubmit = async (event: SyntheticEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault()

    const normalizedUserName = userName.trim()
    let nextUserNameError = ''
    let nextPasswordError = ''

    if (!normalizedUserName) {
      nextUserNameError = 'Ingresa tu nombre de usuario.'
    }

    if (!password) {
      nextPasswordError = 'Ingresa tu contraseña.'
    } else if (password.length < 6) {
      nextPasswordError = 'La contraseña debe tener al menos 6 caracteres.'
    }

    setUserNameError(nextUserNameError)
    setPasswordError(nextPasswordError)

    if (nextUserNameError) {
      setToastMessage(nextUserNameError)
      return
    }

    if (nextPasswordError) {
      setToastMessage(nextPasswordError)
      return
    }

    setIsSubmitting(true)
    try {
      await authService.login({
        userName: normalizedUserName,
        userPassword: password,
      })
      navigate('/home', { replace: true })
    } catch (error) {
      if (error instanceof AuthServiceError) {
        setToastMessage(error.message)
        return
      }

      throw error
    } finally {
      setIsSubmitting(false)
    }
  }

  const togglePasswordVisibility = (): void => {
    setIsPasswordVisible((visible) => !visible)
  }

  const dismissToast = (): void => setToastMessage('')

  return {
    userName,
    password,
    isPasswordVisible,
    isSubmitting,
    toastMessage,
    userNameError,
    passwordError,
    handleUserNameChange,
    handlePasswordChange,
    handleSubmit,
    togglePasswordVisibility,
    dismissToast,
  }
}
