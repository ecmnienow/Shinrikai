import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { api, errorMessage, post } from '../../api/client'
import type { Response, Role, UserProfile } from '../../api/types'
import { useAuth } from '../../auth/AuthContext'
import { PageTitle } from '../../components/common'
import { useDialogs } from '../../components/Dialogs'
import { EMPTY_PERSONAL, invalidPersonal, MIN_PASSWORD, PersonalFields, type PersonalData } from '../../components/UserFields'

/** USR_TYPE gravado para cada papel ("S"/nulo é aluno). */
const ROLES: { role: Role; type: string | null; label: string }[] = [
  { role: 'Student', type: null, label: 'Aluno' },
  { role: 'Teacher', type: 'T', label: 'Professor' },
  { role: 'Administrator', type: 'A', label: 'Administrador' },
]

const roleLabel = (role: Role) => ROLES.find((r) => r.role === role)?.label ?? role

interface UserForm extends PersonalData {
  login: string
  role: Role
  sensitiveBlocked: boolean
  password: string
  repeatPassword: string
}

const EMPTY: UserForm = { ...EMPTY_PERSONAL, login: '', role: 'Student', sensitiveBlocked: false, password: '', repeatPassword: '' }

const toForm = (u: UserProfile): UserForm => ({
  name: u.name ?? '',
  email: u.email ?? '',
  sex: u.sex,
  birthday: u.birthday?.slice(0, 10) ?? '',
  profession: u.profession ?? '',
  otherLanguages: u.otherLanguages ?? '',
  jlpt: u.jlpt,
  login: u.login,
  role: u.role,
  sensitiveBlocked: u.sensitiveBlocked,
  password: '',
  repeatPassword: '',
})

const formatDate = (iso?: string | null) => (iso ? new Date(iso).toLocaleDateString('pt-BR') : '—')

const matches =(u: UserProfile, term: string) =>
  [u.name, u.login, u.email].some((v) => v?.toLowerCase().includes(term))

/** Manutenção de usuários (só administradores): lista, inclusão, alteração de dados, papel e senha, e exclusão. */
export function UsersPage() {
  const { user: me } = useAuth()
  const dialogs = useDialogs()
  const [users, setUsers] = useState<UserProfile[] | null>(null)
  const [filter, setFilter] = useState('')
  const [showDeleted, setShowDeleted] = useState(false)
  /** null: formulário fechado; 0: novo usuário. */
  const [editingId, setEditingId] = useState<number | null>(null)
  const [form, setForm] = useState<UserForm>(EMPTY)
  const [errors, setErrors] = useState<Set<string>>(new Set())
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    try {
      setUsers(await api<UserProfile[]>('/users'))
    } catch (e) {
      dialogs.error(errorMessage(e, 'Não foi possível carregar os usuários.'))
      setUsers([])
    }
  }, [dialogs])

  useEffect(() => {
    load()
  }, [load])

  const set = <K extends keyof UserForm>(key: K, value: UserForm[K]) => setForm((f) => ({ ...f, [key]: value }))
  const cls = (key: string) => (errors.has(key) ? 'is-wrong' : '')
  const isNew = editingId === 0
  const isSelf = editingId === me?.id

  function open(user: UserProfile | null) {
    setEditingId(user?.id ?? 0)
    setForm(user ? toForm(user) : EMPTY)
    setErrors(new Set())
  }

  function close() {
    setEditingId(null)
    setErrors(new Set())
  }

  async function save(e: FormEvent) {
    e.preventDefault()
    const invalid = new Set<string>(invalidPersonal(form))
    if (!form.login.trim()) invalid.add('login')
    if (isNew || form.password || form.repeatPassword) {
      if (form.password.length < MIN_PASSWORD) invalid.add('password')
      if (form.repeatPassword !== form.password) invalid.add('repeatPassword')
    }
    setErrors(invalid)

    if (invalid.has('password')) await dialogs.alert(`A senha deve ter pelo menos ${MIN_PASSWORD} dígitos.`)
    else if (invalid.has('repeatPassword')) await dialogs.alert('A repetição da senha não confere.')
    if (invalid.size > 0) return

    const { role, birthday, ...rest } = form
    // Sem data, o campo fica de fora: o servidor recebe DateTime e não aceita texto vazio.
    const json = { ...rest, birthday: birthday || undefined, type: ROLES.find((r) => r.role === role)!.type }
    setBusy(true)
    try {
      const response = isNew
        ? await post<Response>('/users', json)
        : await api<Response>(`/users/${editingId}`, { method: 'PUT', json })
      await dialogs.success(response.message ?? 'Usuário salvo com sucesso!')
      close()
      await load()
    } catch (err) {
      dialogs.error(errorMessage(err, 'Não foi possível salvar o usuário.'))
    } finally {
      setBusy(false)
    }
  }

  async function remove(user: UserProfile) {
    const message = `Excluir o usuário "${user.name}" (${user.login})? Ele não poderá mais entrar no sistema; o histórico de estudo é mantido e a exclusão pode ser desfeita.`
    if (!(await dialogs.confirm(message, 'Excluir usuário'))) return
    try {
      const response = await api<Response>(`/users/${user.id}`, { method: 'DELETE' })
      await dialogs.success(response.message ?? 'Usuário excluído com sucesso!')
      if (user.id === editingId) close()
      await load()
    } catch (e) {
      dialogs.error(errorMessage(e, 'Não foi possível excluir o usuário.'))
    }
  }

  async function restore(user: UserProfile) {
    try {
      const response = await api<Response>(`/users/${user.id}/restore`, { method: 'PUT' })
      await dialogs.success(response.message ?? 'Usuário restaurado com sucesso!')
      await load()
    } catch (e) {
      dialogs.error(errorMessage(e, 'Não foi possível restaurar o usuário.'))
    }
  }

  const term = filter.trim().toLowerCase()
  const shown = users?.filter((u) => (showDeleted || !u.deleted) && matches(u, term)) ?? []

  return (
    <main>
      <PageTitle>Manutenção de Usuários</PageTitle>

      {editingId !== null && (
        <form className="card stack" onSubmit={save} noValidate>
          <h2>{isNew ? 'Novo usuário' : `Alterar ${form.login}`}</h2>
          <label>Login<input className={cls('login')} value={form.login} maxLength={60} onChange={(e) => set('login', e.target.value)} autoComplete="off" /></label>
          <fieldset disabled={isSelf} aria-describedby={isSelf ? 'self-hint' : undefined}>
            <legend>Tipo de usuário</legend>
            <div className="row" role="radiogroup">
              {ROLES.map(({ role, label }) => (
                <label key={role} className="inline">
                  <input type="radio" name="role" checked={form.role === role} onChange={() => set('role', role)} /> {label}
                </label>
              ))}
            </div>
            {isSelf && <p id="self-hint" className="muted hint">Você não pode retirar o seu próprio acesso de administrador.</p>}
            {!isNew && !isSelf && <p className="muted hint">Um novo tipo vale a partir do próximo login do usuário.</p>}
          </fieldset>

          <PersonalFields value={form} onChange={(key, value) => setForm((f) => ({ ...f, [key]: value }))} errors={errors} />

          <fieldset aria-describedby="sensitive-block-hint">
            <legend>Conteúdo sensível</legend>
            <label className="inline">
              <input type="checkbox" checked={form.sensitiveBlocked} onChange={(e) => set('sensitiveBlocked', e.target.checked)} /> Ocultar nudez, cenas sensuais e cenas macabras das criaturas
            </label>
            <p id="sensitive-block-hint" className="muted hint">Marcado, o usuário não pode reativar no próprio perfil. Menores de 18 anos ou sem data de nascimento já ficam sempre com a versão censurada.</p>
          </fieldset>

          <fieldset className="stack">
            <legend>{isNew ? 'Senha' : 'Nova senha (deixe em branco para manter a atual)'}</legend>
            <label>Senha<input className={cls('password')} type="password" value={form.password} onChange={(e) => set('password', e.target.value)} autoComplete="new-password" /></label>
            <label>Repetir senha<input className={cls('repeatPassword')} type="password" value={form.repeatPassword} onChange={(e) => set('repeatPassword', e.target.value)} autoComplete="new-password" /></label>
          </fieldset>

          <div className="row">
            <button type="submit" className="primary" disabled={busy}>{busy ? 'Salvando…' : isNew ? 'Cadastrar' : 'Alterar'}</button>
            <button type="button" disabled={busy} onClick={close}>Cancelar</button>
          </div>
        </form>
      )}

      <div className="row users-toolbar">
        <input type="search" placeholder="Buscar por nome, login ou email" aria-label="Buscar usuários" value={filter} onChange={(e) => setFilter(e.target.value)} />
        <button type="button" className="primary" onClick={() => open(null)}>Novo usuário</button>
        <label className="inline show-deleted">
          <input type="checkbox" checked={showDeleted} onChange={(e) => setShowDeleted(e.target.checked)} /> Exibir excluídos
        </label>
      </div>

      {users === null ? (
        <p className="notice">Carregando…</p>
      ) : shown.length === 0 ? (
        <p className="notice">{users.length === 0 ? 'Nenhum usuário cadastrado.' : 'Nenhum usuário encontrado.'}</p>
      ) : (
        <table className="data-table">
          <thead>
            <tr><th>Nome</th><th>Login</th><th>Email</th><th>Tipo</th><th>JLPT</th><th>Criado em</th><th aria-label="Ações" /></tr>
          </thead>
          <tbody>
            {shown.map((u) => (
              <tr key={u.id} className={[u.id === editingId && 'selected', u.deleted && 'deleted'].filter(Boolean).join(' ')}>
                <td title={u.deleted ? `Excluído em ${formatDate(u.deleted)}` : undefined}>{u.name}</td>
                <td>{u.login}</td>
                <td>{u.email}</td>
                <td>{roleLabel(u.role)}</td>
                <td>{u.jlpt === 'None' ? '—' : u.jlpt}</td>
                <td title={u.created ? new Date(u.created).toLocaleString('pt-BR') : 'Sem registro'}>{formatDate(u.created)}</td>
                <td className="actions">
                  <button type="button" className="icon" title="Editar" aria-label={`Editar ${u.name}`} onClick={() => open(u)}>✎</button>
                  {u.deleted ? (
                    <button type="button" className="icon" title="Restaurar" aria-label={`Restaurar ${u.name}`} onClick={() => restore(u)}>↺</button>
                  ) : u.id !== me?.id && (
                    <button type="button" className="icon" title="Excluir" aria-label={`Excluir ${u.name}`} onClick={() => remove(u)}>🗑</button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </main>
  )
}
