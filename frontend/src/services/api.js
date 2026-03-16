const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000'

class ApiService {
  constructor() {
    this.baseUrl = API_BASE_URL
  }

  getHeaders() {
    const headers = {
      'Content-Type': 'application/json'
    }
    
    const apiKey = localStorage.getItem('apiKey')
    if (apiKey) {
      headers['X-API-Key'] = apiKey
    }
    
    return headers
  }

  async request(endpoint, options = {}) {
    const url = `${this.baseUrl}${endpoint}`
    
    const config = {
      ...options,
      headers: {
        ...this.getHeaders(),
        ...options.headers
      }
    }
    
    try {
      const response = await fetch(url, config)
      const data = await response.json()
      
      if (!response.ok) {
        throw new Error(data.message || data.error || 'Request failed')
      }
      
      return data
    } catch (error) {
      console.error('API Error:', error)
      throw error
    }
  }

  // Organizations
  async createOrganization(data) {
    return this.request('/v1/organizations', {
      method: 'POST',
      body: JSON.stringify(data)
    })
  }

  async getOrganization(id) {
    return this.request(`/v1/organizations/${id}`)
  }

  async getOrganizationUsage(id) {
    return this.request(`/v1/organizations/${id}/usage`)
  }

  // Backup Jobs
  async getBackupJobs(params = {}) {
    const query = new URLSearchParams(params).toString()
    return this.request(`/v1/backup-jobs?${query}`)
  }

  async getBackupJob(id) {
    return this.request(`/v1/backup-jobs/${id}`)
  }

  async createBackupJob(data) {
    return this.request('/v1/backup-jobs', {
      method: 'POST',
      body: JSON.stringify(data)
    })
  }

  async updateBackupJob(id, data) {
    return this.request(`/v1/backup-jobs/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data)
    })
  }

  async deleteBackupJob(id) {
    return this.request(`/v1/backup-jobs/${id}`, {
      method: 'DELETE'
    })
  }

  async runBackupJob(id) {
    return this.request(`/v1/backup-jobs/${id}/run`, {
      method: 'POST'
    })
  }

  async getBackupJobHistory(id, params = {}) {
    const query = new URLSearchParams(params).toString()
    return this.request(`/v1/backup-jobs/${id}/history?${query}`)
  }

  // Storage
  async getStorageCredentials() {
    return this.request('/v1/storage')
  }

  async getStorageCredential(id) {
    return this.request(`/v1/storage/${id}`)
  }

  async createStorageCredential(data) {
    return this.request('/v1/storage', {
      method: 'POST',
      body: JSON.stringify(data)
    })
  }

  async deleteStorageCredential(id) {
    return this.request(`/v1/storage/${id}`, {
      method: 'DELETE'
    })
  }

  async testStorageCredential(id) {
    return this.request(`/v1/storage/${id}/test`, {
      method: 'GET'
    })
  }

  // API Keys
  async getApiKeys() {
    return this.request('/v1/api-keys')
  }

  async createApiKey(data) {
    return this.request('/v1/api-keys', {
      method: 'POST',
      body: JSON.stringify(data)
    })
  }

  async deleteApiKey(id) {
    return this.request(`/v1/api-keys/${id}`, {
      method: 'DELETE'
    })
  }

  // Health
  async healthCheck() {
    return this.request('/health')
  }
}

export const api = new ApiService()
export default api
