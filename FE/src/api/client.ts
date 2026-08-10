import type {
  ApiResponse,
  MeResponse,
  CreateTaskRequest,
  UpdateTaskRequest,
  TaskDetailsResponse,
  TaskSubmissionResponse,
  EvaluateTaskRequest,
  AddTaskDependencyRequest,
  AddTaskCommentRequest,
  AddAttachmentRequest,
} from '../types/dto'
import { getFakeMeResponse } from '../mocks/user'
import { AUTH_ISSUER, apiFetch } from './config'

export type { ApiResponse, MeResponse } from '../types/dto'
export type {
  CreateTaskRequest,
  UpdateTaskRequest,
  TaskDetailsResponse,
  TaskSummaryResponse,
  TaskSubmissionResponse,
  SubmitTaskRequest,
  EvaluateTaskRequest,
} from '../types/dto'

/** Set VITE_USE_MOCK=true in .env to use fake user and health responses without backend. */
export const useMock = import.meta.env.VITE_USE_MOCK === 'true'

export const authApi = {
  loginUrl(): string {
    const params = new URLSearchParams({
      response_type: 'code',
      client_id: 'exe101-web',
      redirect_uri: `${window.location.origin}/callback`,
      scope: 'openid read write',
    })
    return `${AUTH_ISSUER}/oauth2/authorize?${params}`
  },

  async me(token: string): Promise<ApiResponse<MeResponse>> {
    if (useMock) return Promise.resolve(getFakeMeResponse())
    const r = await apiFetch('/api/v1/users/me', {
      headers: { Authorization: `Bearer ${token}` },
    })
    return r.json()
  },

  async updateProfile(token: string, fullName?: string, avatarUrl?: string, skills?: string[], learningGoals?: string[]): Promise<ApiResponse<MeResponse>> {
    if (useMock) return Promise.resolve(getFakeMeResponse())
    const r = await apiFetch('/api/v1/users/me', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ fullName, avatarUrl, skills, learningGoals }),
    })
    return r.json()
  },

  async login(email: string, password: string): Promise<ApiResponse<{ accessToken: string; refreshToken: string }>> {
    if (useMock) {
      return Promise.resolve({ success: true, data: { accessToken: 'mock-token', refreshToken: 'mock-refresh-token' } })
    }
    const r = await apiFetch('/api/v1/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    })
    return r.json()
  },

  async register(email: string, password: string, fullName: string, referralCode?: string): Promise<ApiResponse<any>> {
    if (useMock) {
      return Promise.resolve({ success: true })
    }
    const body: Record<string, string> = { email, password, fullName }
    if (referralCode?.trim()) body.referralCode = referralCode.trim()
    const r = await apiFetch('/api/v1/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    return r.json()
  },

  async logout(refreshToken: string): Promise<ApiResponse<void>> {
    if (useMock) {
      return Promise.resolve({ success: true })
    }
    const r = await apiFetch('/api/v1/auth/logout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    })
    return r.json()
  },

  async changePassword(token: string, oldPassword: string, newPassword: string): Promise<ApiResponse<string>> {
    if (useMock) {
      return Promise.resolve({ success: true, data: 'Password changed successfully' })
    }
    const r = await apiFetch('/api/v1/auth/change-password', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ oldPassword, newPassword }),
    })
    return r.json()
  },

  async googleLogin(idToken: string): Promise<ApiResponse<{ accessToken: string; refreshToken: string; isNewUser?: boolean }>> {
    if (useMock) {
      return Promise.resolve({ success: true, data: { accessToken: 'mock-token', refreshToken: 'mock-refresh-token', isNewUser: false } })
    }
    const r = await apiFetch('/api/v1/auth/google-login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken }),
    })
    return r.json()
  },

  async applyReferralCode(code: string): Promise<ApiResponse<any>> {
    if (useMock) return Promise.resolve({ success: true, data: {} })
    const r = await apiFetch('/api/v1/auth/referral/apply', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${getStoredToken()}`,
      },
      body: JSON.stringify({ code }),
    })
    return r.json()
  },

  async dismissReferralPrompt(): Promise<ApiResponse<any>> {
    if (useMock) return Promise.resolve({ success: true, data: {} })
    const r = await apiFetch('/api/v1/auth/referral/dismiss', {
      method: 'POST',
      headers: { Authorization: `Bearer ${getStoredToken()}` },
    })
    return r.json()
  },

  async lookupUsers(userSsoList: string[]): Promise<ApiResponse<any[]>> {
    if (useMock) return Promise.resolve({ success: true, data: [] })
    const r = await apiFetch('/api/v1/users/lookup', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${getStoredToken()}`,
      },
      body: JSON.stringify(userSsoList),
    })
    return r.json()
  },

  async getPublicProfile(sso: string): Promise<ApiResponse<any>> {
    if (useMock) return Promise.resolve({ success: true, data: { userSso: sso, fullName: 'Guest Mock', level: 5, exp: 1200, skills: ['Java'], learningGoals: [] } })
    const r = await apiFetch(`/api/v1/public/users/${sso}/profile`, {
      method: 'GET',
    })
    return r.json()
  },

  async refreshToken(refreshToken: string): Promise<ApiResponse<{ accessToken: string; refreshToken: string }>> {
    if (useMock) {
      return Promise.resolve({ success: true, data: { accessToken: 'mock-token', refreshToken: 'mock-refresh-token' } })
    }
    const r = await apiFetch('/api/v1/auth/refresh', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    })
    return r.json()
  },

  async resetPassword(email: string): Promise<ApiResponse<void>> {
    if (useMock) {
      return Promise.resolve({ success: true })
    }
    const r = await apiFetch('/api/v1/auth/reset-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    })
    return r.json()
  },

  async confirmPasswordReset(token: string, newPassword: string): Promise<ApiResponse<string>> {
    if (useMock) {
      return Promise.resolve({ success: true, data: 'Password reset confirmed' })
    }
    const r = await apiFetch('/api/v1/auth/reset-password/confirm', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token, newPassword }),
    })
    return r.json()
  },

  async verifyEmail(rawToken: string): Promise<ApiResponse<string>> {
    if (useMock) {
      return Promise.resolve({ success: true, data: 'Email verified' })
    }
    const r = await apiFetch(`/api/v1/auth/verify-email?rawToken=${encodeURIComponent(rawToken)}`)
    return r.json()
  },

  async resendVerification(email: string): Promise<ApiResponse<void>> {
    if (useMock) {
      return Promise.resolve({ success: true })
    }
    const r = await apiFetch('/api/v1/auth/resend-verification', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    })
    return r.json()
  },

  async toggleUserStatus(userId: number): Promise<ApiResponse<any>> {
    if (useMock) return Promise.resolve({ success: true })
    const r = await apiFetch(`/api/v1/admin/users/${userId}/toggle-status`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${getStoredToken()}` },
    })
    return r.json()
  },
}
export const readApi = {
  async health(): Promise<ApiResponse<{ service: string; status: string }>> {
    if (useMock) return Promise.resolve({ success: true, data: { service: 'read', status: 'UP' } })
    const r = await apiFetch('/api/v1/read/health')
    return r.json()
  },
  async getRooms(): Promise<ApiResponse<any[]>> {
    if (useMock) return Promise.resolve({ success: true, data: [] })
    // Prefer workflow (always needed for create/join). Fall back to read service if workflow list fails.
    try {
      const wr = await apiFetch('/api/v1/workflow/rooms', {
        headers: { Authorization: `Bearer ${getStoredToken()}` },
      })
      if (wr.ok) return wr.json()
    } catch {
      // ignore and try read
    }
    const r = await apiFetch('/api/v1/read/rooms')
    return r.json()
  },
  async getSuggestedRooms(): Promise<ApiResponse<any[]>> {
    if (useMock) return Promise.resolve({ success: true, data: [] })
    try {
      const wr = await apiFetch('/api/v1/workflow/rooms/suggested', {
        headers: { Authorization: `Bearer ${getStoredToken()}` },
      })
      if (wr.ok) return wr.json()
    } catch {
      // ignore
    }
    const r = await apiFetch('/api/v1/read/rooms/suggested')
    return r.json()
  },
  async getRoomDetail(roomId: string | number): Promise<ApiResponse<any>> {
    if (useMock) return Promise.resolve({ success: true })
    const r = await apiFetch(`/api/v1/read/rooms/${roomId}`)
    return r.json()
  },
  async getRoomTimeline(roomId: string | number): Promise<ApiResponse<any>> {
    if (useMock) return Promise.resolve({ success: true })
    const r = await apiFetch(`/api/v1/read/rooms/${roomId}/events`)
    return r.json()
  },
  async getRoomParticipants(roomId: string | number): Promise<ApiResponse<any[]>> {
    if (useMock) return Promise.resolve({ success: true, data: [] })
    const r = await apiFetch(`/api/v1/read/rooms/${roomId}/participants`)
    return r.json()
  },
  async getMyRooms(): Promise<ApiResponse<any[]>> {
    if (useMock) return Promise.resolve({ success: true, data: [] })
    try {
      const wr = await apiFetch('/api/v1/workflow/rooms/my', {
        headers: { Authorization: `Bearer ${getStoredToken()}` },
      })
      if (wr.ok) return wr.json()
    } catch {
      // ignore
    }
    const r = await apiFetch('/api/v1/read/rooms/my', {
      headers: { Authorization: `Bearer ${getStoredToken()}` },
    })
    return r.json()
  },
}

export const workflowApi = {
  async health(): Promise<ApiResponse<{ service: string; status: string }>> {
    if (useMock) return Promise.resolve({ success: true, data: { service: 'workflow', status: 'UP' } })
    const r = await apiFetch('/api/v1/workflow/health')
    return r.json()
  },
  async createRoom(
    title: string,
    description: string,
    goalDescription: string,
    goalDurationDays: number,
    maxMembers: number,
    isPremium: boolean,
    isPublic: boolean,
    roomType = 'SOCIAL',
    topic?: string
  ): Promise<ApiResponse<any>> {
    if (useMock) return Promise.resolve({ success: true })
    const r = await apiFetch('/api/v1/workflow/rooms', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${getStoredToken()}`,
      },
      body: JSON.stringify({
        title,
        description,
        goalDescription,
        goalDurationDays,
        maxMembers,
        isPremium,
        isPublic,
        roomType,
        topic,
      }),
    })
    return r.json()
  },
  async joinRoom(roomId: string | number, inviteCode = ''): Promise<ApiResponse<any>> {
    if (useMock) return Promise.resolve({ success: true })
    const r = await apiFetch(`/api/v1/workflow/rooms/${roomId}/join`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${getStoredToken()}`,
      },
      body: JSON.stringify({ inviteCode }),
    })
    return r.json()
  },
  async leaveRoom(roomId: string | number): Promise<ApiResponse<any>> {
    if (useMock) return Promise.resolve({ success: true })
    const r = await apiFetch(`/api/v1/workflow/rooms/${roomId}/leave`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${getStoredToken()}`,
      },
    })
    return r.json()
  },
  async getWebRtcConfig(roomId: string | number): Promise<ApiResponse<any>> {
    if (useMock) return Promise.resolve({ success: true })
    const r = await apiFetch(`/api/v1/workflow/rooms/${roomId}/webrtc-config`, {
      headers: {
        Authorization: `Bearer ${getStoredToken()}`,
      },
    })
    return r.json()
  },
  async getUsers(): Promise<ApiResponse<any[]>> {
    if (useMock) return Promise.resolve({ success: true, data: [] })
    const r = await apiFetch('/api/v1/users', {
      headers: { Authorization: `Bearer ${getStoredToken()}` },
    })
    return r.json()
  },
  async searchUsers(q: string): Promise<ApiResponse<any[]>> {
    if (useMock) return Promise.resolve({ success: true, data: [] })
    const qs = q.trim() ? `?q=${encodeURIComponent(q.trim())}` : ''
    const r = await apiFetch(`/api/v1/users/search${qs}`, {
      headers: { Authorization: `Bearer ${getStoredToken()}` },
    })
    return r.json()
  },
  async getNotifications(): Promise<ApiResponse<any[]>> {
    if (useMock) return Promise.resolve({ success: true, data: [] })
    const r = await apiFetch('/api/v1/workflow/personal/notifications', {
      headers: { Authorization: `Bearer ${getStoredToken()}` },
    })
    return r.json()
  },
  async markNotificationAsRead(notificationId: number): Promise<ApiResponse<any>> {
    if (useMock) return Promise.resolve({ success: true })
    const r = await apiFetch(`/api/v1/workflow/personal/notifications/${notificationId}/read`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${getStoredToken()}` },
    })
    return r.json()
  },
  async markAllNotificationsAsRead(): Promise<ApiResponse<any>> {
    if (useMock) return Promise.resolve({ success: true })
    const r = await apiFetch('/api/v1/workflow/personal/notifications/read-all', {
      method: 'POST',
      headers: { Authorization: `Bearer ${getStoredToken()}` },
    })
    return r.json()
  },
  async getMyTeams(): Promise<ApiResponse<any[]>> {
    if (useMock) return Promise.resolve({ success: true, data: [] })
    const r = await apiFetch('/api/v1/workflow/teams/my', {
      headers: { Authorization: `Bearer ${getStoredToken()}` },
    })
    return r.json()
  },
  async createTeam(
    name: string,
    description: string,
    avatarUrl?: string,
    isPrivate?: boolean,
    maxMembers?: number
  ): Promise<ApiResponse<any>> {
    if (useMock) return Promise.resolve({ success: true })
    const r = await apiFetch('/api/v1/workflow/teams', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${getStoredToken()}`,
      },
      body: JSON.stringify({ name, description, avatarUrl, isPrivate, maxMembers }),
    })
    return r.json()
  },
  async joinTeam(inviteCode: string): Promise<ApiResponse<any>> {
    if (useMock) return Promise.resolve({ success: true })
    const r = await apiFetch('/api/v1/workflow/teams/join', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${getStoredToken()}`,
      },
      body: JSON.stringify({ inviteCode }),
    })
    return r.json()
  },
  async getTeamDetail(teamId: string | number): Promise<ApiResponse<any>> {
    if (useMock) return Promise.resolve({ success: true })
    const r = await apiFetch(`/api/v1/workflow/teams/${teamId}`, {
      headers: { Authorization: `Bearer ${getStoredToken()}` },
    })
    return r.json()
  },
  async getProjects(teamId: string | number): Promise<ApiResponse<any[]>> {
    if (useMock) return Promise.resolve({ success: true, data: [] })
    const r = await apiFetch(`/api/v1/workflow/teams/${teamId}/projects`, {
      headers: { Authorization: `Bearer ${getStoredToken()}` },
    })
    return r.json()
  },
  async getProject(projectId: string | number): Promise<ApiResponse<any>> {
    if (useMock) return Promise.resolve({ success: true })
    const r = await apiFetch(`/api/v1/workflow/projects/${projectId}`, {
      headers: { Authorization: `Bearer ${getStoredToken()}` },
    })
    return r.json()
  },
  async createProject(teamId: string | number, name: string, description: string): Promise<ApiResponse<any>> {
    if (useMock) return Promise.resolve({ success: true })
    const r = await apiFetch(`/api/v1/workflow/teams/${teamId}/projects`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${getStoredToken()}`,
      },
      body: JSON.stringify({ name, description }),
    })
    return r.json()
  },
  async getBoard(projectId: string | number): Promise<ApiResponse<any>> {
    if (useMock) return Promise.resolve({ success: true })
    const r = await apiFetch(`/api/v1/workflow/projects/${projectId}/board`, {
      headers: { Authorization: `Bearer ${getStoredToken()}` },
    })
    return r.json()
  },
  async moveTask(projectId: string | number, taskId: string | number, targetColumnId: string | number): Promise<ApiResponse<any>> {
    if (useMock) return Promise.resolve({ success: true })
    const r = await apiFetch(`/api/v1/workflow/projects/${projectId}/board/tasks/${taskId}/move`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${getStoredToken()}`,
      },
      body: JSON.stringify({ targetColumnId }),
    })
    return r.json()
  },
  async createColumn(projectId: string | number, name: string, position: number, colorCode = '#ffffff'): Promise<ApiResponse<any>> {
    if (useMock) return Promise.resolve({ success: true })
    const r = await apiFetch(`/api/v1/workflow/projects/${projectId}/board/columns`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${getStoredToken()}`,
      },
      body: JSON.stringify({ name, position, colorCode }),
    })
    return r.json()
  },
  async createTask(projectId: string | number, data: CreateTaskRequest): Promise<ApiResponse<TaskDetailsResponse>> {
    if (useMock) return Promise.resolve({ success: true })
    const r = await apiFetch(`/api/v1/workflow/projects/${projectId}/tasks`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${getStoredToken()}`,
      },
      body: JSON.stringify(data),
    })
    return r.json()
  },
  async getTask(taskId: string | number): Promise<ApiResponse<TaskDetailsResponse>> {
    if (useMock) return Promise.resolve({ success: true })
    const r = await apiFetch(`/api/v1/workflow/tasks/${taskId}`, {
      headers: { Authorization: `Bearer ${getStoredToken()}` },
    })
    return r.json()
  },
  async getFocusRoomTasks(): Promise<ApiResponse<any[]>> {
    if (useMock) return Promise.resolve({ success: true, data: [] })
    const r = await apiFetch('/api/v1/workflow/focus-room/tasks', {
      headers: { Authorization: `Bearer ${getStoredToken()}` },
    })
    return r.json()
  },
  async createFocusRoomTask(title: string, dueDate?: string): Promise<ApiResponse<any>> {
    if (useMock) return Promise.resolve({ success: true, data: { id: Date.now(), title, isCompleted: false } })
    const r = await apiFetch('/api/v1/workflow/focus-room/tasks', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${getStoredToken()}`,
      },
      body: JSON.stringify({ title, dueDate }),
    })
    return r.json()
  },
  async updateFocusRoomTask(taskId: number, title?: string, dueDate?: string, isCompleted?: boolean): Promise<ApiResponse<any>> {
    if (useMock) return Promise.resolve({ success: true })
    const r = await apiFetch(`/api/v1/workflow/focus-room/tasks/${taskId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${getStoredToken()}`,
      },
      body: JSON.stringify({ title, dueDate, isCompleted }),
    })
    return r.json()
  },
  async deleteFocusRoomTask(taskId: number): Promise<ApiResponse<any>> {
    if (useMock) return Promise.resolve({ success: true })
    const r = await apiFetch(`/api/v1/workflow/focus-room/tasks/${taskId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${getStoredToken()}` },
    })
    return r.json()
  },
  async startSession(roomId: number | null, sessionType: string): Promise<ApiResponse<any>> {
    if (useMock) return Promise.resolve({ success: true, data: { sessionId: 123 } })
    const r = await apiFetch('/api/v1/workflow/personal/tracking/sessions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${getStoredToken()}`,
      },
      body: JSON.stringify({ roomId, sessionType }),
    })
    return r.json()
  },
  async endSession(sessionId: number): Promise<ApiResponse<any>> {
    if (useMock) return Promise.resolve({ success: true, data: { expEarned: 50 } })
    const r = await apiFetch(`/api/v1/workflow/personal/tracking/sessions/${sessionId}/end`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${getStoredToken()}`,
      },
    })
    return r.json()
  },
  async getWeeklyStudyHours(): Promise<ApiResponse<number[]>> {
    if (useMock) return Promise.resolve({ success: true, data: [1.2, 2.5, 0.8, 3.0, 0.5, 4.2, 1.0] })
    const r = await apiFetch('/api/v1/workflow/personal/tracking/sessions/weekly', {
      headers: { Authorization: `Bearer ${getStoredToken()}` },
    })
    return r.json()
  },
  async createNote(content: string, isPinned = false, tags = '', linkedToId?: number, linkedToType?: string): Promise<ApiResponse<any>> {
    if (useMock) return Promise.resolve({ success: true })
    const r = await apiFetch('/api/v1/workflow/personal/tracking/notes', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${getStoredToken()}`,
      },
      body: JSON.stringify({ content, isPinned, tags: tags || null, linkedToId, linkedToType }),
    })
    return r.json()
  },
  async getNotes(): Promise<ApiResponse<any[]>> {
    if (useMock) return Promise.resolve({ success: true, data: [] })
    const r = await apiFetch('/api/v1/workflow/personal/tracking/notes', {
      headers: { Authorization: `Bearer ${getStoredToken()}` },
    })
    return r.json()
  },
  async deleteNote(noteId: number): Promise<ApiResponse<any>> {
    if (useMock) return Promise.resolve({ success: true })
    const r = await apiFetch(`/api/v1/workflow/personal/tracking/notes/${noteId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${getStoredToken()}` },
    })
    return r.json()
  },
  async generateQuiz(documentId: number, prompt: string): Promise<ApiResponse<any>> {
    if (useMock) return Promise.resolve({ success: true })
    const r = await apiFetch('/api/v1/workflow/personal/quizzes/generate', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${getStoredToken()}`,
      },
      body: JSON.stringify({ documentId, prompt }),
    })
    return r.json()
  },
  async startQuizAttempt(quizId: number): Promise<ApiResponse<any>> {
    if (useMock) return Promise.resolve({ success: true, data: { attemptId: 456 } })
    const r = await apiFetch('/api/v1/workflow/personal/quiz-attempts/start', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${getStoredToken()}`,
      },
      body: JSON.stringify({ quizId }),
    })
    return r.json()
  },
  async submitQuizAttempt(attemptId: number, answers: any[]): Promise<ApiResponse<any>> {
    if (useMock) return Promise.resolve({ success: true })
    const r = await apiFetch(`/api/v1/workflow/personal/quiz-attempts/${attemptId}/submit`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${getStoredToken()}`,
      },
      body: JSON.stringify({ answers }),
    })
    return r.json()
  },
  async getQuizAttemptHistory(quizId: number): Promise<ApiResponse<any[]>> {
    if (useMock) return Promise.resolve({ success: true, data: [] })
    const r = await apiFetch(`/api/v1/workflow/personal/quiz-attempts/history/${quizId}`, {
      headers: { Authorization: `Bearer ${getStoredToken()}` },
    })
    return r.json()
  },
  async getQuizAttemptDetail(attemptId: number): Promise<ApiResponse<any>> {
    if (useMock) return Promise.resolve({ success: true })
    const r = await apiFetch(`/api/v1/workflow/personal/quiz-attempts/${attemptId}`, {
      headers: { Authorization: `Bearer ${getStoredToken()}` },
    })
    return r.json()
  },
  async checkoutPayOs(packageId: number): Promise<ApiResponse<any>> {
    if (useMock) return Promise.resolve({ success: true, data: { checkoutUrl: 'http://localhost:5173/dashboard' } })
    const r = await apiFetch(`/api/v1/workflow/payment/checkout?packageId=${packageId}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${getStoredToken()}` },
    })
    return r.json()
  },
  async checkoutSubscription(planId: number): Promise<ApiResponse<any>> {
    if (useMock) return Promise.resolve({ success: true, data: { checkoutUrl: 'http://localhost:5173/subscription' } })
    const r = await apiFetch('/api/v1/workflow/payment/subscription/checkout', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${getStoredToken()}`,
      },
      body: JSON.stringify({ planId }),
    })
    return r.json()
  },
  async confirmPayOsPayment(orderCode: number): Promise<ApiResponse<{ paymentId: number; status: string; productType: string; message: string }>> {
    if (useMock) {
      return Promise.resolve({
        success: true,
        data: { paymentId: orderCode, status: 'PAID', productType: 'SUBSCRIPTION', message: 'Payment confirmed.' },
      })
    }
    const r = await apiFetch(`/api/v1/workflow/payment/payos/confirm?orderCode=${orderCode}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${getStoredToken()}` },
    })
    return r.json()
  },
  async getCoinPackages(): Promise<ApiResponse<any[]>> {
    if (useMock) return Promise.resolve({ success: true, data: [] })
    const r = await apiFetch('/api/v1/workflow/payment/coin-packages', {
      headers: { Authorization: `Bearer ${getStoredToken()}` },
    })
    return r.json()
  },
  async getUserWallet(): Promise<ApiResponse<any>> {
    if (useMock) return Promise.resolve({ success: true, data: { balance: 100 } })
    const r = await apiFetch('/api/v1/workflow/payment/wallet', {
      headers: { Authorization: `Bearer ${getStoredToken()}` },
    })
    return r.json()
  },
  async getTransactions(): Promise<ApiResponse<any[]>> {
    if (useMock) return Promise.resolve({ success: true, data: [] })
    const r = await apiFetch('/api/v1/workflow/payment/transactions', {
      headers: { Authorization: `Bearer ${getStoredToken()}` },
    })
    return r.json()
  },
  async getSubscriptionPlans(): Promise<ApiResponse<any[]>> {
    if (useMock) return Promise.resolve({ success: true, data: [] })
    const r = await apiFetch('/api/v1/workflow/payment/subscription/plans', {
      headers: { Authorization: `Bearer ${getStoredToken()}` },
    })
    return r.json()
  },
  async getQuizQuestions(quizId: number): Promise<ApiResponse<any[]>> {
    if (useMock) return Promise.resolve({ success: true, data: [] })
    const r = await apiFetch(`/api/v1/workflow/personal/quizzes/${quizId}/questions`, {
      headers: { Authorization: `Bearer ${getStoredToken()}` },
    })
    return r.json()
  },
  async getSummaries(): Promise<ApiResponse<any[]>> {
    if (useMock) return Promise.resolve({ success: true, data: [] })
    const r = await apiFetch('/api/v1/workflow/personal/summaries/history', {
      headers: { Authorization: `Bearer ${getStoredToken()}` },
    })
    return r.json()
  },
  async getQuizSets(q?: string, difficulty?: string): Promise<ApiResponse<any[]>> {
    if (useMock) return Promise.resolve({ success: true, data: [] })
    const params = new URLSearchParams()
    if (q) params.append('q', q)
    if (difficulty) params.append('difficulty', difficulty)
    const url = `/api/v1/workflow/personal/quiz-sets${params.toString() ? `?${params.toString()}` : ''}`
    const r = await apiFetch(url, {
      headers: { Authorization: `Bearer ${getStoredToken()}` },
    })
    const res = await r.json()
    if (res.success && Array.isArray(res.data)) {
      res.data = [...res.data].sort((a: any, b: any) => b.quizId - a.quizId)
    }
    return res
  },
  async updateQuizSetSharing(quizId: number, visibility: string): Promise<ApiResponse<any>> {
    if (useMock) return Promise.resolve({ success: true })
    const r = await apiFetch(`/api/v1/workflow/personal/quiz-sets/${quizId}/sharing`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${getStoredToken()}`,
      },
      body: JSON.stringify({ visibility }),
    })
    return r.json()
  },
  async uploadDocument(file: File, title?: string): Promise<ApiResponse<any>> {
    if (useMock) return Promise.resolve({ success: true, data: { documentId: 789 } })
    const formData = new FormData()
    formData.append('file', file)
    if (title) formData.append('title', title)

    const r = await apiFetch('/api/v1/workflow/personal/documents', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${getStoredToken()}`,
      },
      body: formData,
    })
    return r.json()
  },
  async getDocuments(): Promise<ApiResponse<any[]>> {
    if (useMock) return Promise.resolve({ success: true, data: [] })
    const r = await apiFetch('/api/v1/workflow/personal/documents', {
      headers: { Authorization: `Bearer ${getStoredToken()}` },
    })
    return r.json()
  },
  async askDocumentQuestion(documentId: number, question: string): Promise<ApiResponse<any>> {
    if (useMock) return Promise.resolve({ success: true, data: "Mock answer" })
    const r = await apiFetch(`/api/v1/workflow/personal/documents/${documentId}/ask`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${getStoredToken()}`,
      },
      body: JSON.stringify({ question }),
    })
    return r.json()
  },
  async changeUserStatus(userSso: string, status: string): Promise<ApiResponse<any>> {
    if (useMock) return Promise.resolve({ success: true })
    const r = await apiFetch(`/api/v1/workflow/personal/admin/users/${userSso}/change-status?status=${encodeURIComponent(status)}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${getStoredToken()}` },
    })
    return r.json()
  },
  async adjustUserWallet(userSso: string, amount: number, reason: string): Promise<ApiResponse<any>> {
    if (useMock) return Promise.resolve({ success: true })
    const r = await apiFetch(`/api/v1/workflow/personal/admin/users/${userSso}/adjust-wallet?amount=${amount}&reason=${encodeURIComponent(reason)}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${getStoredToken()}` },
    })
    return r.json()
  },
  async createAdminUser(email: string, password: string, fullName: string, systemRole: string): Promise<ApiResponse<any>> {
    if (useMock) return Promise.resolve({ success: true })
    const r = await apiFetch('/api/v1/workflow/personal/admin/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getStoredToken()}` },
      body: JSON.stringify({ email, password, fullName, systemRole }),
    })
    return r.json()
  },
  async updateAdminUserRole(userSso: string, systemRole: string): Promise<ApiResponse<any>> {
    if (useMock) return Promise.resolve({ success: true })
    const r = await apiFetch(`/api/v1/workflow/personal/admin/users/${userSso}/role`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getStoredToken()}` },
      body: JSON.stringify({ systemRole }),
    })
    return r.json()
  },
  async updateAdminUserPlan(userSso: string, planType: string, durationDays?: number): Promise<ApiResponse<any>> {
    if (useMock) return Promise.resolve({ success: true })
    const r = await apiFetch(`/api/v1/workflow/personal/admin/users/${userSso}/plan`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getStoredToken()}` },
      body: JSON.stringify({ planType, durationDays: durationDays ?? null, planExpiresAt: null }),
    })
    return r.json()
  },
  async forceCloseAdminRoom(roomId: number): Promise<ApiResponse<any>> {
    if (useMock) return Promise.resolve({ success: true })
    const r = await apiFetch(`/api/v1/workflow/personal/admin/rooms/${roomId}/force-close`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${getStoredToken()}` },
    })
    return r.json()
  },
  async getMySupportMessages(): Promise<ApiResponse<any[]>> {
    if (useMock) return Promise.resolve({ success: true, data: [] })
    const r = await apiFetch('/api/v1/workflow/personal/support/messages', {
      headers: { Authorization: `Bearer ${getStoredToken()}` },
    })
    return r.json()
  },
  async sendSupportMessage(message: string): Promise<ApiResponse<any>> {
    if (useMock) return Promise.resolve({ success: true })
    const r = await apiFetch('/api/v1/workflow/personal/support/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getStoredToken()}` },
      body: JSON.stringify({ message }),
    })
    return r.json()
  },
  async submitFeedback(payload: { rating: number; category: string; message: string }): Promise<ApiResponse<any>> {
    if (useMock) return Promise.resolve({ success: true, data: { ...payload, feedbackId: Date.now(), status: 'NEW' } })
    const r = await apiFetch('/api/v1/workflow/personal/feedback', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getStoredToken()}` },
      body: JSON.stringify(payload),
    })
    return r.json()
  },
  async getMyFeedback(): Promise<ApiResponse<any[]>> {
    if (useMock) return Promise.resolve({ success: true, data: [] })
    const r = await apiFetch('/api/v1/workflow/personal/feedback/mine', {
      headers: { Authorization: `Bearer ${getStoredToken()}` },
    })
    return r.json()
  },
  async getAdminFeedback(status?: string): Promise<ApiResponse<any[]>> {
    if (useMock) return Promise.resolve({ success: true, data: [] })
    const qs = status && status !== 'all' ? `?status=${encodeURIComponent(status)}` : ''
    const r = await apiFetch(`/api/v1/workflow/personal/admin/feedback${qs}`, {
      headers: { Authorization: `Bearer ${getStoredToken()}` },
    })
    return r.json()
  },
  async updateAdminFeedbackStatus(feedbackId: number, status: string): Promise<ApiResponse<any>> {
    if (useMock) return Promise.resolve({ success: true, data: { feedbackId, status } })
    const r = await apiFetch(`/api/v1/workflow/personal/admin/feedback/${feedbackId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getStoredToken()}` },
      body: JSON.stringify({ status }),
    })
    return r.json()
  },
  async getAdminSupportConversations(): Promise<ApiResponse<any[]>> {
    if (useMock) return Promise.resolve({ success: true, data: [] })
    const r = await apiFetch('/api/v1/workflow/personal/admin/support/conversations', {
      headers: { Authorization: `Bearer ${getStoredToken()}` },
    })
    return r.json()
  },
  async getAdminSupportConversation(userSso: string): Promise<ApiResponse<any[]>> {
    if (useMock) return Promise.resolve({ success: true, data: [] })
    const r = await apiFetch(`/api/v1/workflow/personal/admin/support/conversations/${userSso}`, {
      headers: { Authorization: `Bearer ${getStoredToken()}` },
    })
    return r.json()
  },
  async sendAdminSupportReply(userSso: string, message: string): Promise<ApiResponse<any>> {
    if (useMock) return Promise.resolve({ success: true })
    const r = await apiFetch(`/api/v1/workflow/personal/admin/support/conversations/${userSso}/messages`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getStoredToken()}` },
      body: JSON.stringify({ message }),
    })
    return r.json()
  },
  async setSystemConfig(key: string, value: string, description?: string): Promise<ApiResponse<any>> {
    if (useMock) return Promise.resolve({ success: true })
    const url = `/api/v1/workflow/personal/admin/configs?key=${encodeURIComponent(key)}&value=${encodeURIComponent(value)}${description ? `&description=${encodeURIComponent(description)}` : ''}`
    const r = await apiFetch(url, {
      method: 'POST',
      headers: { Authorization: `Bearer ${getStoredToken()}` },
    })
    return r.json()
  },
  async getAuditLogs(): Promise<ApiResponse<any[]>> {
    if (useMock) return Promise.resolve({ success: true, data: [] })
    const r = await apiFetch('/api/v1/workflow/personal/admin/audit-logs', {
      headers: { Authorization: `Bearer ${getStoredToken()}` },
    })
    return r.json()
  },
  async getAdminOverview(): Promise<ApiResponse<any>> {
    if (useMock) return Promise.resolve({ success: true, data: { totalUsers: 0, activeUsers: 0 } })
    const r = await apiFetch('/api/v1/workflow/personal/admin/overview', {
      headers: { Authorization: `Bearer ${getStoredToken()}` },
    })
    return r.json()
  },
  async getAdminRooms(): Promise<ApiResponse<any[]>> {
    if (useMock) return Promise.resolve({ success: true, data: [] })
    const r = await apiFetch('/api/v1/workflow/personal/admin/rooms', {
      headers: { Authorization: `Bearer ${getStoredToken()}` },
    })
    return r.json()
  },
  async getAdminUserGrowth(months = 6): Promise<ApiResponse<{ label: string; value: number }[]>> {
    if (useMock) return Promise.resolve({ success: true, data: [] })
    const r = await apiFetch(`/api/v1/workflow/personal/admin/overview/user-growth?months=${months}`, {
      headers: { Authorization: `Bearer ${getStoredToken()}` },
    })
    return r.json()
  },
  async getAdminPlanDistribution(): Promise<ApiResponse<{ label: string; value: number }[]>> {
    if (useMock) return Promise.resolve({ success: true, data: [] })
    const r = await apiFetch('/api/v1/workflow/personal/admin/overview/plan-distribution', {
      headers: { Authorization: `Bearer ${getStoredToken()}` },
    })
    return r.json()
  },
  async getAdminPaymentTransactions(status?: string): Promise<ApiResponse<any[]>> {
    if (useMock) return Promise.resolve({ success: true, data: [] })
    const qs = status && status !== 'all' ? `?status=${encodeURIComponent(status)}` : ''
    const r = await apiFetch(`/api/v1/workflow/personal/admin/payment-transactions${qs}`, {
      headers: { Authorization: `Bearer ${getStoredToken()}` },
    })
    return r.json()
  },
  async getAdminRevenueKpis(): Promise<ApiResponse<any>> {
    if (useMock) return Promise.resolve({ success: true, data: { totalRevenue: 0, totalTransactions: 0, currency: 'VND' } })
    const r = await apiFetch('/api/v1/workflow/personal/admin/revenue/kpis', {
      headers: { Authorization: `Bearer ${getStoredToken()}` },
    })
    return r.json()
  },
  async getAdminRevenueOverTime(months = 6): Promise<ApiResponse<{ label: string; value: number }[]>> {
    if (useMock) return Promise.resolve({ success: true, data: [] })
    const r = await apiFetch(`/api/v1/workflow/personal/admin/revenue/over-time?months=${months}`, {
      headers: { Authorization: `Bearer ${getStoredToken()}` },
    })
    return r.json()
  },
  async getAdminSubscriptionsVsCancellations(months = 6): Promise<ApiResponse<{ label: string; series: { subscriptions: number; cancellations: number } }[]>> {
    if (useMock) return Promise.resolve({ success: true, data: [] })
    const r = await apiFetch(`/api/v1/workflow/personal/admin/reports/subscriptions-vs-cancellations?months=${months}`, {
      headers: { Authorization: `Bearer ${getStoredToken()}` },
    })
    return r.json()
  },
  async getAdminRevenueDistribution(): Promise<ApiResponse<{ label: string; value: number }[]>> {
    if (useMock) return Promise.resolve({ success: true, data: [] })
    const r = await apiFetch('/api/v1/workflow/personal/admin/revenue/distribution', {
      headers: { Authorization: `Bearer ${getStoredToken()}` },
    })
    return r.json()
  },
  async getReportedUsers(): Promise<ApiResponse<any[]>> {
    if (useMock) return Promise.resolve({ success: true, data: [] })
    const r = await apiFetch('/api/v1/workflow/personal/admin/reported-users', {
      headers: { Authorization: `Bearer ${getStoredToken()}` },
    })
    return r.json()
  },
  async banReportedUser(userSso: string): Promise<ApiResponse<any>> {
    if (useMock) return Promise.resolve({ success: true })
    const r = await apiFetch(`/api/v1/workflow/personal/admin/reported-users/${userSso}/ban`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${getStoredToken()}` },
    })
    return r.json()
  },

  // â”€â”€ Meetings â”€â”€
  async createMeeting(teamId: number, title: string, projectId?: number, agenda?: string, description?: string, scheduledStart?: string, scheduledEnd?: string): Promise<ApiResponse<any>> {
    if (useMock) return Promise.resolve({ success: true, data: { meetingId: 1 } })
    const r = await apiFetch(`/api/v1/workflow/teams/${teamId}/meetings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getStoredToken()}` },
      body: JSON.stringify({
        title,
        projectId,
        agenda: agenda || 'ChÆ°Æ¡ng trÃ¬nh há»p',
        description: description || 'MÃ´ táº£ cuá»™c há»p',
        scheduledStart: scheduledStart || new Date().toISOString(),
        scheduledEnd: scheduledEnd || new Date(Date.now() + 3600000).toISOString()
      }),
    })
    return r.json()
  },
  async getActiveMeeting(teamId: number): Promise<ApiResponse<any>> {
    if (useMock) return Promise.resolve({ success: true, data: null })
    const r = await apiFetch(`/api/v1/workflow/teams/${teamId}/meetings/active`, {
      headers: { Authorization: `Bearer ${getStoredToken()}` },
    })
    return r.json()
  },
  async joinMeeting(meetingId: number): Promise<ApiResponse<any>> {
    if (useMock) return Promise.resolve({ success: true })
    const r = await apiFetch(`/api/v1/workflow/meetings/${meetingId}/join`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${getStoredToken()}` },
    })
    return r.json()
  },
  async addMeetingNote(meetingId: number, content: string, isShared?: boolean): Promise<ApiResponse<any>> {
    if (useMock) return Promise.resolve({ success: true })
    const r = await apiFetch(`/api/v1/workflow/meetings/${meetingId}/notes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getStoredToken()}` },
      body: JSON.stringify({ content, isShared }),
    })
    return r.json()
  },
  async endMeeting(meetingId: number): Promise<ApiResponse<any>> {
    if (useMock) return Promise.resolve({ success: true })
    const r = await apiFetch(`/api/v1/workflow/meetings/${meetingId}/end`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${getStoredToken()}` },
    })
    return r.json()
  },
  async getMeetingSummary(meetingId: number): Promise<ApiResponse<any>> {
    if (useMock) return Promise.resolve({ success: true })
    const r = await apiFetch(`/api/v1/workflow/meetings/${meetingId}/summary`, {
      headers: { Authorization: `Bearer ${getStoredToken()}` },
    })
    return r.json()
  },
  async transcribeMeeting(meetingId: number, file: File): Promise<ApiResponse<any>> {
    if (useMock) return Promise.resolve({ success: true })
    const formData = new FormData()
    formData.append('file', file)
    const r = await apiFetch(`/api/v1/workflow/meetings/${meetingId}/transcribe`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${getStoredToken()}`,
      },
      body: formData,
    })
    return r.json()
  },
  async exportProjectTasks(projectId: number): Promise<Blob> {
    if (useMock) {
      const csvContent =
        '=== TASK LIST ===\n' +
        'Task ID,Title,Description,Status,Priority,Assignee,Estimated Hours,Actual Hours,Start Date,Due Date,Completed At,Created By\n' +
        '1,Sample Task,This is mock data,OPEN,MEDIUM,Member A,2,,2026-01-01,2026-01-10,,Owner Name\n' +
        '\n=== MEMBER TASK STATISTICS ===\n' +
        'Member,Role,Total Assigned,To Do,In Progress,In Review,Done,Other\n' +
        'Owner Name,OWNER,0,0,0,0,0,0\n' +
        'Member A,MEMBER,1,1,0,0,0,0\n'
      return new Blob([csvContent], { type: 'text/csv;charset=utf-8' })
    }
    const r = await apiFetch(`/api/v1/workflow/projects/${projectId}/export`, {
      headers: { Authorization: `Bearer ${getStoredToken()}` },
    })
    return r.blob()
  },

  // â”€â”€ Schedules / Calendar â”€â”€
  async createScheduleCategory(name: string, color?: string, icon?: string): Promise<ApiResponse<any>> {
    if (useMock) return Promise.resolve({ success: true })
    const r = await apiFetch('/api/v1/workflow/personal/schedules/categories', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getStoredToken()}` },
      body: JSON.stringify({ name, color, icon }),
    })
    return r.json()
  },
  async getScheduleCategories(): Promise<ApiResponse<any[]>> {
    if (useMock) return Promise.resolve({ success: true, data: [] })
    const r = await apiFetch('/api/v1/workflow/personal/schedules/categories', {
      headers: { Authorization: `Bearer ${getStoredToken()}` },
    })
    return r.json()
  },
  async createSchedule(title: string, startTime: string, endTime: string, categoryId?: number, description?: string, location?: string, isAllDay?: boolean): Promise<ApiResponse<any>> {
    if (useMock) return Promise.resolve({ success: true })
    const r = await apiFetch('/api/v1/workflow/personal/schedules', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getStoredToken()}` },
      body: JSON.stringify({ title, startTime, endTime, categoryId, description, location, isAllDay }),
    })
    return r.json()
  },
  async assistSchedule(prompt: string): Promise<ApiResponse<{ reply: string; created?: any }>> {
    if (useMock) {
      return Promise.resolve({
        success: true,
        data: { reply: `Sure! I've noted: ${prompt}`, created: null },
      })
    }
    const r = await apiFetch('/api/v1/workflow/personal/schedules/assist', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getStoredToken()}` },
      body: JSON.stringify({ prompt }),
    })
    return r.json()
  },
  async getSchedules(): Promise<ApiResponse<any[]>> {
    if (useMock) return Promise.resolve({ success: true, data: [] })
    const r = await apiFetch('/api/v1/workflow/personal/schedules', {
      headers: { Authorization: `Bearer ${getStoredToken()}` },
    })
    return r.json()
  },
  async deleteSchedule(scheduleId: number): Promise<ApiResponse<any>> {
    if (useMock) return Promise.resolve({ success: true })
    const r = await apiFetch(`/api/v1/workflow/personal/schedules/${scheduleId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${getStoredToken()}` },
    })
    return r.json()
  },
  async updateSchedule(
    scheduleId: number,
    title: string,
    startTime: string,
    endTime: string,
    categoryId?: number,
    description?: string,
    location?: string,
    isAllDay?: boolean,
  ): Promise<ApiResponse<any>> {
    if (useMock) return Promise.resolve({ success: true, data: { scheduleId, title } })
    const r = await apiFetch(`/api/v1/workflow/personal/schedules/${scheduleId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${getStoredToken()}`,
      },
      body: JSON.stringify({
        title,
        startTime,
        endTime,
        categoryId: categoryId ?? null,
        description: description ?? null,
        location: location ?? null,
        isAllDay: !!isAllDay,
      }),
    })
    return r.json()
  },

  // â”€â”€ Chat / AI Conversations â”€â”€
  async createConversation(title?: string, contextType?: string): Promise<ApiResponse<any>> {
    if (useMock) {
      return Promise.resolve({
        success: true,
        data: {
          conversationId: Date.now(),
          title: title || 'TrÃ² chuyá»‡n má»›i',
          contextType: contextType || 'GENERAL',
          lastMessageAt: new Date().toISOString()
        }
      })
    }
    const r = await apiFetch('/api/v1/workflow/personal/chat/conversations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getStoredToken()}` },
      body: JSON.stringify({ title, contextType }),
    })
    return r.json()
  },
  async getConversations(): Promise<ApiResponse<any[]>> {
    if (useMock) {
      return Promise.resolve({
        success: true,
        data: [
          { conversationId: 1, title: 'Giáº£i thÃ­ch quang há»£p', lastMessageAt: new Date().toISOString() },
          { conversationId: 2, title: 'TÃ³m táº¯t chÆ°Æ¡ng 3 Lá»‹ch sá»­', lastMessageAt: new Date().toISOString() }
        ]
      })
    }
    const r = await apiFetch('/api/v1/workflow/personal/chat/conversations', {
      headers: { Authorization: `Bearer ${getStoredToken()}` },
    })
    return r.json()
  },
  async sendChatMessage(conversationId: number, content: string, documentId?: number): Promise<ApiResponse<any>> {
    if (useMock) {
      return Promise.resolve({
        success: true,
        data: {
          messageId: Date.now(),
          sender: 'ASSISTANT',
          messageText: `ÄÃ¢y lÃ  cÃ¢u tráº£ lá»i thá»­ nghiá»‡m tá»« AI cho cÃ¢u há»i: "${content}"`,
          sentAt: new Date().toISOString()
        }
      })
    }
    const r = await apiFetch(`/api/v1/workflow/personal/chat/conversations/${conversationId}/messages`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getStoredToken()}` },
      body: JSON.stringify({ messageText: content, documentId }),
    })
    return r.json()
  },
  async getChatMessages(conversationId: number): Promise<ApiResponse<any[]>> {
    if (useMock) {
      return Promise.resolve({
        success: true,
        data: [
          { messageId: 101, sender: 'USER', messageText: 'ChÃ o AI Tutor', sentAt: new Date().toISOString() },
          { messageId: 102, sender: 'ASSISTANT', messageText: 'Xin chÃ o! TÃ´i cÃ³ thá»ƒ giÃºp gÃ¬ cho báº¡n hÃ´m nay?', sentAt: new Date().toISOString() }
        ]
      })
    }
    const r = await apiFetch(`/api/v1/workflow/personal/chat/conversations/${conversationId}/messages`, {
      headers: { Authorization: `Bearer ${getStoredToken()}` },
    })
    return r.json()
  },

  // â”€â”€ Room Posts â”€â”€
  async createRoomPost(roomId: number, content: string): Promise<ApiResponse<any>> {
    if (useMock) return Promise.resolve({ success: true })
    const r = await apiFetch(`/api/v1/workflow/rooms/${roomId}/posts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getStoredToken()}` },
      body: JSON.stringify({ content }),
    })
    return r.json()
  },
  async getRoomPosts(roomId: number): Promise<ApiResponse<any[]>> {
    if (useMock) return Promise.resolve({ success: true, data: [] })
    const r = await apiFetch(`/api/v1/workflow/rooms/${roomId}/posts`, {
      headers: { Authorization: `Bearer ${getStoredToken()}` },
    })
    return r.json()
  },
  async pinRoomPost(roomId: number, postId: number): Promise<ApiResponse<any>> {
    if (useMock) return Promise.resolve({ success: true })
    const r = await apiFetch(`/api/v1/workflow/rooms/${roomId}/posts/${postId}/pin`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${getStoredToken()}` },
    })
    return r.json()
  },
  async deleteRoomPost(roomId: number, postId: number): Promise<ApiResponse<any>> {
    if (useMock) return Promise.resolve({ success: true })
    const r = await apiFetch(`/api/v1/workflow/rooms/${roomId}/posts/${postId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${getStoredToken()}` },
    })
    return r.json()
  },

  // â”€â”€ Room Matching â”€â”€
  async matchRoom(preferences: any): Promise<ApiResponse<any>> {
    if (useMock) return Promise.resolve({ success: true, data: [] })
    const r = await apiFetch('/api/v1/workflow/rooms/matching', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getStoredToken()}` },
      body: JSON.stringify(preferences),
    })
    return r.json()
  },

  // â”€â”€ Room Management â”€â”€
  async closeRoom(roomId: number): Promise<ApiResponse<any>> {
    if (useMock) return Promise.resolve({ success: true })
    const r = await apiFetch(`/api/v1/workflow/rooms/${roomId}/close`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${getStoredToken()}` },
    })
    return r.json()
  },
  async openRoom(roomId: number): Promise<ApiResponse<any>> {
    if (useMock) return Promise.resolve({ success: true })
    const r = await apiFetch(`/api/v1/workflow/rooms/${roomId}/open`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${getStoredToken()}` },
    })
    return r.json()
  },
  async kickRoomMember(roomId: number, targetUserSso: string): Promise<ApiResponse<any>> {
    if (useMock) return Promise.resolve({ success: true })
    const r = await apiFetch(`/api/v1/workflow/rooms/${roomId}/members/kick`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getStoredToken()}` },
      body: JSON.stringify({ targetUserSso }),
    })
    return r.json()
  },
  async promoteRoomHost(roomId: number, targetUserSso: string): Promise<ApiResponse<any>> {
    if (useMock) return Promise.resolve({ success: true })
    const r = await apiFetch(`/api/v1/workflow/rooms/${roomId}/members/promote-host`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getStoredToken()}` },
      body: JSON.stringify({ targetUserSso }),
    })
    return r.json()
  },
  async getRoomDetail(roomId: number): Promise<ApiResponse<any>> {
    if (useMock) return Promise.resolve({ success: true })
    const r = await apiFetch(`/api/v1/workflow/rooms/${roomId}`, {
      headers: { Authorization: `Bearer ${getStoredToken()}` },
    })
    return r.json()
  },
  async getRoomTimeline(roomId: number): Promise<ApiResponse<any>> {
    if (useMock) return Promise.resolve({ success: true })
    const r = await apiFetch(`/api/v1/workflow/rooms/${roomId}/timeline`, {
      headers: { Authorization: `Bearer ${getStoredToken()}` },
    })
    return r.json()
  },

  // â”€â”€ Flashcard Review â”€â”€
  async reviewFlashcard(quizId: number, quizQuestionId: number, quality: number): Promise<ApiResponse<any>> {
    if (useMock) return Promise.resolve({ success: true })
    const r = await apiFetch('/api/v1/workflow/personal/flashcards/review', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getStoredToken()}` },
      body: JSON.stringify({ quizId, quizQuestionId, quality }),
    })
    return r.json()
  },

  // â”€â”€ Mindmaps â”€â”€
  async createMindmap(documentId: number, title: string, content: string): Promise<ApiResponse<any>> {
    if (useMock) return Promise.resolve({ success: true })
    const r = await apiFetch('/api/v1/workflow/personal/mindmaps', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getStoredToken()}` },
      body: JSON.stringify({ documentId, title, content }),
    })
    return r.json()
  },
  async getMindmaps(): Promise<ApiResponse<any[]>> {
    if (useMock) return Promise.resolve({ success: true, data: [] })
    const r = await apiFetch('/api/v1/workflow/personal/mindmaps', {
      headers: { Authorization: `Bearer ${getStoredToken()}` },
    })
    return r.json()
  },
  async summarizeDocument(documentId: number, summaryType?: string, prompt?: string): Promise<ApiResponse<any>> {
    if (useMock) return Promise.resolve({ success: true, data: { content: 'This is a mock summary.' } })
    const r = await apiFetch(`/api/v1/workflow/personal/documents/${documentId}/summarize`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getStoredToken()}` },
      body: JSON.stringify({ summaryType, prompt }),
    })
    return r.json()
  },
  async getSummaryHistory(): Promise<ApiResponse<any[]>> {
    if (useMock) return Promise.resolve({ success: true, data: [] })
    const r = await apiFetch('/api/v1/workflow/personal/summaries/history', {
      headers: { Authorization: `Bearer ${getStoredToken()}` },
    })
    return r.json()
  },

  // â”€â”€ Team Management â”€â”€
  async updateTeam(teamId: number, data: any): Promise<ApiResponse<any>> {
    if (useMock) return Promise.resolve({ success: true })
    const r = await apiFetch(`/api/v1/workflow/teams/${teamId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getStoredToken()}` },
      body: JSON.stringify(data),
    })
    return r.json()
  },
  async deleteTeam(teamId: number): Promise<ApiResponse<any>> {
    if (useMock) return Promise.resolve({ success: true })
    const r = await apiFetch(`/api/v1/workflow/teams/${teamId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${getStoredToken()}` },
    })
    return r.json()
  },
  async addTeamMember(teamId: number, userSso: string): Promise<ApiResponse<any>> {
    if (useMock) return Promise.resolve({ success: true })
    const r = await apiFetch(`/api/v1/workflow/teams/${teamId}/members`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getStoredToken()}` },
      body: JSON.stringify({ userSso }),
    })
    return r.json()
  },
  async getTeamMembers(teamId: number): Promise<ApiResponse<any[]>> {
    if (useMock) return Promise.resolve({ success: true, data: [] })
    const r = await apiFetch(`/api/v1/workflow/teams/${teamId}/members`, {
      headers: { Authorization: `Bearer ${getStoredToken()}` },
    })
    return r.json()
  },
  async removeTeamMember(teamId: number, targetUserSso: string): Promise<ApiResponse<any>> {
    if (useMock) return Promise.resolve({ success: true })
    const r = await apiFetch(`/api/v1/workflow/teams/${teamId}/members/${targetUserSso}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${getStoredToken()}` },
    })
    return r.json()
  },
  async leaveTeam(teamId: number): Promise<ApiResponse<any>> {
    if (useMock) return Promise.resolve({ success: true })
    const r = await apiFetch(`/api/v1/workflow/teams/${teamId}/leave`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${getStoredToken()}` },
    })
    return r.json()
  },
  async regenerateInviteCode(teamId: number): Promise<ApiResponse<any>> {
    if (useMock) return Promise.resolve({ success: true })
    const r = await apiFetch(`/api/v1/workflow/teams/${teamId}/regenerate-invite`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${getStoredToken()}` },
    })
    return r.json()
  },

  // â”€â”€ Task Submissions â”€â”€
  async submitTask(taskId: number, content: string, attachments?: string): Promise<ApiResponse<TaskSubmissionResponse>> {
    if (useMock) return Promise.resolve({ success: true })
    const r = await apiFetch(`/api/v1/workflow/tasks/${taskId}/submissions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getStoredToken()}` },
      body: JSON.stringify({ content, attachments }),
    })
    return r.json()
  },
  async getTaskSubmissions(taskId: number): Promise<ApiResponse<TaskSubmissionResponse[]>> {
    if (useMock) return Promise.resolve({ success: true, data: [] })
    const r = await apiFetch(`/api/v1/workflow/tasks/${taskId}/submissions`, {
      headers: { Authorization: `Bearer ${getStoredToken()}` },
    })
    return r.json()
  },
  async evaluateSubmission(
    submissionId: number,
    grade: number,
    feedback: string,
    status?: EvaluateTaskRequest['status']
  ): Promise<ApiResponse<TaskSubmissionResponse>> {
    if (useMock) return Promise.resolve({ success: true })
    const r = await apiFetch(`/api/v1/workflow/submissions/${submissionId}/evaluate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getStoredToken()}` },
      body: JSON.stringify({ grade, feedback, status }),
    })
    return r.json()
  },

  // â”€â”€ Task Extra â”€â”€
  async assignTask(taskId: number, targetUserSso: string): Promise<ApiResponse<TaskDetailsResponse>> {
    if (useMock) return Promise.resolve({ success: true })
    const r = await apiFetch(`/api/v1/workflow/tasks/${taskId}/assign`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getStoredToken()}` },
      body: JSON.stringify({ targetUserSso }),
    })
    return r.json()
  },
  async addTaskDependency(
    taskId: number,
    dependsOnTaskId: number,
    dependencyType?: string
  ): Promise<ApiResponse<TaskDetailsResponse>> {
    if (useMock) return Promise.resolve({ success: true })
    const body: AddTaskDependencyRequest = { dependsOnTaskId, dependencyType: dependencyType ?? null }
    const r = await apiFetch(`/api/v1/workflow/tasks/${taskId}/dependencies`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getStoredToken()}` },
      body: JSON.stringify(body),
    })
    return r.json()
  },
  async addTaskComment(taskId: number, content: string, attachments?: string): Promise<ApiResponse<TaskDetailsResponse>> {
    if (useMock) return Promise.resolve({ success: true })
    const body: AddTaskCommentRequest = { content, attachments: attachments ?? null }
    const r = await apiFetch(`/api/v1/workflow/tasks/${taskId}/comments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getStoredToken()}` },
      body: JSON.stringify(body),
    })
    return r.json()
  },
  async addTaskAttachment(
    taskId: number,
    title: string,
    url: string,
    attachmentType?: string
  ): Promise<ApiResponse<TaskDetailsResponse>> {
    if (useMock) return Promise.resolve({ success: true })
    const body: AddAttachmentRequest = { title, url, attachmentType: attachmentType ?? null }
    const r = await apiFetch(`/api/v1/workflow/tasks/${taskId}/attachments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getStoredToken()}` },
      body: JSON.stringify(body),
    })
    return r.json()
  },
  async updateTask(taskId: number, data: UpdateTaskRequest): Promise<ApiResponse<TaskDetailsResponse>> {
    if (useMock) return Promise.resolve({ success: true })
    const r = await apiFetch(`/api/v1/workflow/tasks/${taskId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getStoredToken()}` },
      body: JSON.stringify(data),
    })
    return r.json()
  },
  async deleteTask(taskId: number): Promise<ApiResponse<void>> {
    if (useMock) return Promise.resolve({ success: true })
    const r = await apiFetch(`/api/v1/workflow/tasks/${taskId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${getStoredToken()}` },
    })
    return r.json()
  },

  // â”€â”€ Admin Coin Packages â”€â”€
  async createCoinPackage(data: any): Promise<ApiResponse<any>> {
    if (useMock) return Promise.resolve({ success: true })
    const r = await apiFetch('/api/v1/workflow/personal/admin/coin-packages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getStoredToken()}` },
      body: JSON.stringify(data),
    })
    return r.json()
  },
  async updateCoinPackage(packageId: number, data: any): Promise<ApiResponse<any>> {
    if (useMock) return Promise.resolve({ success: true })
    const r = await apiFetch(`/api/v1/workflow/personal/admin/coin-packages/${packageId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getStoredToken()}` },
      body: JSON.stringify(data),
    })
    return r.json()
  },

  // â”€â”€ Admin Subscription Plans â”€â”€
  async getAdminSubscriptionPlans(): Promise<ApiResponse<any[]>> {
    if (useMock) return Promise.resolve({ success: true, data: [] })
    const r = await apiFetch('/api/v1/workflow/personal/admin/subscription-plans', {
      headers: { Authorization: `Bearer ${getStoredToken()}` },
    })
    return r.json()
  },
  async createSubscriptionPlan(data: any): Promise<ApiResponse<any>> {
    if (useMock) return Promise.resolve({ success: true })
    const r = await apiFetch('/api/v1/workflow/personal/admin/subscription-plans', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getStoredToken()}` },
      body: JSON.stringify(data),
    })
    return r.json()
  },
  async updateSubscriptionPlan(planId: number, data: any): Promise<ApiResponse<any>> {
    if (useMock) return Promise.resolve({ success: true })
    const r = await apiFetch(`/api/v1/workflow/personal/admin/subscription-plans/${planId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getStoredToken()}` },
      body: JSON.stringify(data),
    })
    return r.json()
  },

  // â”€â”€ Project update/delete â”€â”€
  async updateProject(projectId: number, data: any): Promise<ApiResponse<any>> {
    if (useMock) return Promise.resolve({ success: true })
    const r = await apiFetch(`/api/v1/workflow/projects/${projectId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getStoredToken()}` },
      body: JSON.stringify(data),
    })
    return r.json()
  },
  async deleteProject(projectId: number): Promise<ApiResponse<any>> {
    if (useMock) return Promise.resolve({ success: true })
    const r = await apiFetch(`/api/v1/workflow/projects/${projectId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${getStoredToken()}` },
    })
    return r.json()
  },
  async deleteDocument(documentId: number): Promise<ApiResponse<any>> {
    if (useMock) return Promise.resolve({ success: true })
    const r = await apiFetch(`/api/v1/workflow/personal/documents/${documentId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${getStoredToken()}` },
    })
    return r.json()
  },
  async getPublicAchievements(userSso: string): Promise<ApiResponse<any[]>> {
    if (useMock) {
      return Promise.resolve({
        success: true,
        data: [
          { achievementId: 1, name: 'FIRST_STEP', displayName: 'Khá»Ÿi Äáº§u Vá»¯ng Cháº¯c', description: 'Äáº¡t chuá»—i há»c táº­p liÃªn tiáº¿p 1 ngÃ y', iconUrl: 'https://cdn-icons-png.flaticon.com/512/3112/3112946.png', requirementType: 'STREAK', requirementValue: 1, progress: 1, isUnlocked: true },
          { achievementId: 2, name: 'THREE_DAY_STREAK', displayName: 'Ná»— Lá»±c KhÃ´ng Ngá»«ng', description: 'Duy trÃ¬ chuá»—i há»c táº­p 3 ngÃ y liÃªn tiáº¿p', iconUrl: 'https://cdn-icons-png.flaticon.com/512/2583/2583272.png', requirementType: 'STREAK', requirementValue: 3, progress: 1, isUnlocked: false }
        ]
      })
    }
    const r = await apiFetch(`/api/v1/workflow/public/achievements/${userSso}`, {
      method: 'GET'
    })
    return r.json()
  },
}

export function getStoredToken(): string | null {
  return localStorage.getItem('access_token')
}

export function setStoredToken(token: string): void {
  localStorage.setItem('access_token', token)
}

export function clearStoredToken(): void {
  localStorage.removeItem('access_token')
}
