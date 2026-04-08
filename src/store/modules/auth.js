const TOKEN_KEY = 'leave_ai_token'
const USER_KEY = 'leave_ai_user'

function loadUser() {
  try {
    const raw = localStorage.getItem(USER_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export default {
  namespaced: true,
  state: {
    token: localStorage.getItem(TOKEN_KEY) || '',
    user: loadUser()
  },
  getters: {
    isLoggedIn: (s) => !!s.token,
    role: (s) => (s.user ? s.user.role : null),
    isAdmin: (s) => s.user && s.user.role === 1
  },
  mutations: {
    setAuth(state, { token, user }) {
      state.token = token
      state.user = user
      if (token) localStorage.setItem(TOKEN_KEY, token)
      else localStorage.removeItem(TOKEN_KEY)
      if (user) localStorage.setItem(USER_KEY, JSON.stringify(user))
      else localStorage.removeItem(USER_KEY)
    },
    clear(state) {
      state.token = ''
      state.user = null
      localStorage.removeItem(TOKEN_KEY)
      localStorage.removeItem(USER_KEY)
    }
  },
  actions: {}
}
