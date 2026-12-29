export const money = (value) => Number(value || 0).toLocaleString('en-IN')
export const date = (value) => value ? new Date(value).toLocaleDateString('en-IN') : '-'
export const time = (value) => value ? new Date(value).toLocaleTimeString() : '-'
export const errorMessage = (error) => error?.response?.data?.message || 'Something went wrong. Please try again.'
