import { describe, it, expect } from 'vitest'
import { AxiosError } from 'axios'
import { getSignInErrorKey } from './auth'
import { getChangePasswordError, passwordRules } from './change-password'

const httpError = (status: number, data: unknown = {}) =>
  new AxiosError('x', 'ERR', undefined, undefined, {
    status,
    data,
    statusText: '',
    headers: {},
    config: {} as never,
  })

describe('getSignInErrorKey', () => {
  it('reports a network problem when there is no response', () => {
    expect(getSignInErrorKey(new AxiosError('Network Error', 'ERR_NETWORK'))).toBe('errors.network')
    expect(getSignInErrorKey(new Error('boom'))).toBe('errors.network')
  })
  it('reports wrong credentials for 400/401', () => {
    expect(getSignInErrorKey(httpError(400))).toBe('errors.invalidCredentials')
    expect(getSignInErrorKey(httpError(401))).toBe('errors.invalidCredentials')
  })
  it('distinguishes server errors and throttling', () => {
    expect(getSignInErrorKey(httpError(503))).toBe('errors.server')
    expect(getSignInErrorKey(httpError(429))).toBe('errors.tooMany')
  })
})

describe('change password helpers', () => {
  it('mirrors the API rules', () => {
    expect(passwordRules.minLength('1234567')).toBe(false)
    expect(passwordRules.minLength('12345678')).toBe(true)
    expect(passwordRules.notNumeric('12345678')).toBe(false)
    expect(passwordRules.notNumeric('abc12345')).toBe(true)
  })
  it('surfaces the first server validation message', () => {
    expect(getChangePasswordError(httpError(400, { new_password: ['This password is too common.'] }))).toEqual({
      text: 'This password is too common.',
    })
    expect(getChangePasswordError(new AxiosError('Network Error'))).toEqual({ key: 'errors.network' })
  })
})
