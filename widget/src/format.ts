const numberFormatter = new Intl.NumberFormat('en-US', { maximumFractionDigits: 3 })

export const formatNumber = (value: number) => numberFormatter.format(value)
