import axios from 'axios'

/** 404 (or 403) from a parent endpoint: the child is not theirs. */
export const isNotFound = (error: unknown) =>
  axios.isAxiosError(error) && (error.response?.status === 404 || error.response?.status === 403)
