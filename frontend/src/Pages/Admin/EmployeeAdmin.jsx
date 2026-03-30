// src/Pages/Admin/EmployeeAdmin.jsx
import { useState, useEffect } from 'react';
import { userService } from '../../services/api';
import '../../styles/AdminShared.css';

const EMPTY_FORM = { nombre: '', apellidos: '', email: '', institution_id: '', password: '' };

const EmployeeAdmin = ({ activeInstitution, institutions = [] }) => {
    const [employees, setEmployees]         = useState([]);
    const [loading, setLoading]             = useState(true);
    const [showForm, setShowForm]           = useState(false);
    const [editTarget, setEditTarget]       = useState(null);
    const [form, setForm]                   = useState(EMPTY_FORM);
    const [errors, setErrors]               = useState({});
    const [saving, setSaving]               = useState(false);
    const [deleteConfirm, setDeleteConfirm] = useState(null);
    const [search, setSearch]               = useState('');
    const [apiError, setApiError]           = useState('');

    const loadEmployees = async () => {
        try {
            setLoading(true);
            const instId = activeInstitution?.id || null;
            const data = await userService.getEmployees(instId);
            setEmployees(data.employees || []);
        } catch (err) {
            console.error('Error cargando empleados:', err);
            setApiError('Error al cargar empleados');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadEmployees();
    }, [activeInstitution]);

    const openCreate = () => { setEditTarget(null); setForm(EMPTY_FORM); setErrors({}); setApiError(''); setShowForm(true); };
    const openEdit   = (emp) => {
        setEditTarget(emp);
        setForm({
            nombre: emp.nombre,
            apellidos: emp.apellidos,
            email: emp.email,
            institution_id: String(emp.institution?.id || ''),
            password: ''
        });
        setErrors({}); setApiError(''); setShowForm(true);
    };

    const validate = () => {
        const e = {};
        if (!form.nombre.trim())    e.nombre      = 'Requerido';
        if (!form.apellidos.trim()) e.apellidos   = 'Requerido';
        if (!form.email.trim() || !/\S+@\S+\.\S+/.test(form.email)) e.email = 'Email inválido';
        if (!form.institution_id)   e.institution_id = 'Selecciona institución';
        if (!editTarget && !form.password.trim()) e.password = 'Requerido en creación';
        if (form.password && form.password.length > 0 && form.password.length < 6) e.password = 'Mínimo 6 caracteres';
        setErrors(e);
        return Object.keys(e).length === 0;
    };

    const handleSave = async () => {
        if (!validate()) return;
        setSaving(true);
        try {
            if (!editTarget) {
                await userService.createEmployee({
                    nombre: form.nombre,
                    apellidos: form.apellidos,
                    email: form.email,
                    password: form.password,
                    institution_id: parseInt(form.institution_id)
                });
            } else {
                await userService.updateEmployee(editTarget.id, {
                    nombre: form.nombre,
                    apellidos: form.apellidos,
                    email: form.email,
                    institution_id: parseInt(form.institution_id),
                    password: form.password || undefined
                });
            }
            setShowForm(false);
            await loadEmployees();
        } catch (err) {
            const msg = err?.response?.data?.error || 'Error al guardar';
            setErrors(prev => ({ ...prev, _global: msg }));
        } finally {
            setSaving(false);
        }
    };

    const handleToggle = async (emp) => {
        try {
            await userService.toggleEmployee(emp.id);
            await loadEmployees();
        } catch (err) {
            setApiError(err?.response?.data?.error || 'Error al cambiar estado');
        }
    };

    const handleDelete = async (emp) => {
        try {
            await userService.delete(emp.id);
            setDeleteConfirm(null);
            await loadEmployees();
        } catch (err) {
            setDeleteConfirm(null);
            setApiError(err?.response?.data?.error || 'Error al eliminar empleado');
        }
    };

    const instName = (emp) => emp.institution?.name || '—';

    const filtered = employees.filter(e =>
        `${e.nombre} ${e.apellidos} ${e.email}`.toLowerCase().includes(search.toLowerCase())
    );

    return (
        <div className="admin-view">
            <div className="view-header">
                <div>
                    <h2 className="view-title">👥 Empleados</h2>
                    <p className="view-subtitle">{activeInstitution ? activeInstitution.name : 'Todos los centros'}</p>
                </div>
                <button className="btn-admin-primary" onClick={openCreate}>+ Nuevo</button>
            </div>

            {apiError && (
                <div className="api-error-banner" onClick={() => setApiError('')}>
                    ⚠️ {apiError}
                </div>
            )}

            <div className="stats-row">
                <div className="stat-card"><span className="stat-num">{filtered.length}</span><span className="stat-label">Total</span></div>
                <div className="stat-card"><span className="stat-num">{filtered.filter(e => e.active !== false).length}</span><span className="stat-label">Activos</span></div>
                <div className="stat-card"><span className="stat-num">{filtered.filter(e => e.active === false).length}</span><span className="stat-label">Inactivos</span></div>
            </div>

            <div className="admin-search-wrap">
                <span className="search-icon-admin">🔍</span>
                <input
                    type="text" className="admin-search"
                    placeholder="Buscar por nombre o email..."
                    value={search} onChange={e => setSearch(e.target.value)}
                />
            </div>

            <div className="admin-table-wrap">
                {loading ? (
                    <div className="table-empty">Cargando...</div>
                ) : (
                    <table className="admin-table">
                        <thead>
                            <tr><th>Empleado</th><th>Email</th><th>Institución</th><th>Estado</th><th>Acciones</th></tr>
                        </thead>
                        <tbody>
                            {filtered.map(emp => (
                                <tr key={emp.id}>
                                    <td><span className="emp-avatar">👤</span><strong>{emp.nombre}</strong> {emp.apellidos}</td>
                                    <td className="text-muted">{emp.email}</td>
                                    <td className="text-muted">{instName(emp)}</td>
                                    <td>
                                        <span className={`table-badge ${emp.active !== false ? 'badge-active' : 'badge-inactive'}`}>
                                            {emp.active !== false ? '✅ Activo' : '⏸️ Inactivo'}
                                        </span>
                                    </td>
                                    <td>
                                        <div className="table-actions">
                                            <button className="btn-table-edit"   onClick={() => openEdit(emp)}>Editar</button>
                                            <button className="btn-table-toggle" onClick={() => handleToggle(emp)}>
                                                {emp.active !== false ? 'Pausar' : 'Activar'}
                                            </button>
                                            <button className="btn-table-delete" onClick={() => { setApiError(''); setDeleteConfirm(emp); }}>Eliminar</button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
                {!loading && filtered.length === 0 && <div className="table-empty">No se encontraron empleados.</div>}
            </div>

            {/* Form Modal */}
            {showForm && (
                <div className="modal-overlay" onClick={() => setShowForm(false)}>
                    <div className="admin-modal" onClick={e => e.stopPropagation()}>
                        <h3 className="modal-title">{editTarget ? 'Editar empleado' : 'Nuevo empleado'}</h3>

                        {errors._global && <div className="api-error-banner">{errors._global}</div>}

                        <div className="form-row-2">
                            <div className="form-group">
                                <label className="form-lbl">Nombre</label>
                                <input className={`admin-input ${errors.nombre ? 'input-error' : ''}`}
                                    value={form.nombre} onChange={e => setForm(p => ({...p, nombre: e.target.value}))} placeholder="Nombre" />
                                {errors.nombre && <span className="input-error-msg">{errors.nombre}</span>}
                            </div>
                            <div className="form-group">
                                <label className="form-lbl">Apellidos</label>
                                <input className={`admin-input ${errors.apellidos ? 'input-error' : ''}`}
                                    value={form.apellidos} onChange={e => setForm(p => ({...p, apellidos: e.target.value}))} placeholder="Apellidos" />
                                {errors.apellidos && <span className="input-error-msg">{errors.apellidos}</span>}
                            </div>
                        </div>

                        <div className="form-group">
                            <label className="form-lbl">Email</label>
                            <input type="email" className={`admin-input ${errors.email ? 'input-error' : ''}`}
                                value={form.email} onChange={e => setForm(p => ({...p, email: e.target.value}))} placeholder="empleado@caffe.es" />
                            {errors.email && <span className="input-error-msg">{errors.email}</span>}
                        </div>

                        <div className="form-row-2">
                            <div className="form-group">
                                <label className="form-lbl">Institución</label>
                                <select className={`admin-select ${errors.institution_id ? 'input-error' : ''}`}
                                    value={form.institution_id} onChange={e => setForm(p => ({...p, institution_id: e.target.value}))}>
                                    <option value="">Seleccionar...</option>
                                    {institutions.map(i => <option key={i.id} value={i.id}>{i.name}</option>)}
                                </select>
                                {errors.institution_id && <span className="input-error-msg">{errors.institution_id}</span>}
                            </div>
                            <div className="form-group">
                                <label className="form-lbl">
                                    Contraseña
                                    {editTarget && <span className="optional"> (vacío = sin cambios)</span>}
                                </label>
                                <input type="password" className={`admin-input ${errors.password ? 'input-error' : ''}`}
                                    value={form.password} onChange={e => setForm(p => ({...p, password: e.target.value}))} placeholder="••••••••" />
                                {errors.password && <span className="input-error-msg">{errors.password}</span>}
                            </div>
                        </div>

                        <div className="modal-footer-btns">
                            <button className="btn-modal-cancel" onClick={() => setShowForm(false)} disabled={saving}>Cancelar</button>
                            <button className="btn-modal-save"   onClick={handleSave} disabled={saving}>
                                {saving ? 'Guardando...' : (editTarget ? 'Guardar cambios' : 'Crear empleado')}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Delete Confirm */}
            {deleteConfirm && (
                <div className="modal-overlay" onClick={() => setDeleteConfirm(null)}>
                    <div className="admin-modal admin-modal-sm" onClick={e => e.stopPropagation()}>
                        <h3 className="modal-title">¿Eliminar empleado?</h3>
                        <p className="modal-hint">Se eliminará a <strong>{deleteConfirm.nombre} {deleteConfirm.apellidos}</strong>.</p>
                        <div className="modal-footer-btns">
                            <button className="btn-modal-cancel" onClick={() => setDeleteConfirm(null)}>Cancelar</button>
                            <button className="btn-modal-delete" onClick={() => handleDelete(deleteConfirm)}>Eliminar</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default EmployeeAdmin;
