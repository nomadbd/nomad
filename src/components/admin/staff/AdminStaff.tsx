import React, { useState, useEffect } from 'react';
import { supabase } from '@/supabaseClient';
import { StaffBottomSheet, StaffMember } from './StaffBottomSheet';
import { MessageIcon, EmailIcon } from '@/components/icons';

interface AdminStaffProps {
  searchQuery?: string;
  isFilterOpen?: boolean;
  isSearchOpen?: boolean;
  dateFormat?: string;
  isAddOpen?: boolean;
  onCloseAdd?: () => void;
  onNavigateToTab?: (tab: string, params?: Record<string, string>) => void;
}

export default function AdminStaff({
  searchQuery = '',
  isFilterOpen = false,
  isAddOpen = false,
  onCloseAdd,
  onNavigateToTab,
}: AdminStaffProps) {
  const [staffList, setStaffList] = useState<StaffMember[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [roleFilter, setRoleFilter] = useState<string>('ALL');

  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [currentUserRole, setCurrentUserRole] = useState<string | null>(null);
  const [currentUserIsOwner, setCurrentUserIsOwner] = useState<boolean>(false);

  const [bottomSheetStaff, setBottomSheetStaff] = useState<StaffMember | null>(null);

  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newRole, setNewRole] = useState('STAFF');
  const [newDesignation, setNewDesignation] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  const [emailCheckInfo, setEmailCheckInfo] = useState<{
    found: boolean;
    role?: string;
  } | null>(null);
  const [checkingEmail, setCheckingEmail] = useState(false);
  const [adminConfirmInput, setAdminConfirmInput] = useState('');

  const isPrimaryOwner =
    currentUserRole === 'SUPER_ADMIN' && currentUserIsOwner;

  const fetchCurrentUser = async () => {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        setCurrentUserId(user.id);
        const { data: userProfile } = await supabase
          .from('profiles')
          .select('role, is_owner')
          .eq('id', user.id)
          .single();
        if (userProfile) {
          setCurrentUserRole((userProfile.role || '').toUpperCase());
          setCurrentUserIsOwner(Boolean(userProfile.is_owner));
        }
      }
    } catch (err) {
      console.error('Error fetching current user:', err);
    }
  };

  const fetchStaff = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .in('role', ['SUPER_ADMIN', 'ADMIN', 'MANAGER', 'STAFF'])
        .order('created_at', { ascending: false });

      if (error) throw error;
      setStaffList(data || []);
    } catch (err) {
      console.error('Error fetching staff:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCurrentUser();
    fetchStaff();
  }, []);

  useEffect(() => {
    if (!newEmail.trim() || !newEmail.includes('@')) {
      setEmailCheckInfo(null);
      return;
    }

    const timer = setTimeout(async () => {
      setCheckingEmail(true);
      const cleanEmail = newEmail.trim().toLowerCase();

      try {
        const { data: profileData } = await supabase
          .from('profiles')
          .select('role')
          .eq('email', cleanEmail)
          .maybeSingle();

        if (profileData) {
          const rawRole = (profileData.role || 'CUSTOMER').toUpperCase();
          setEmailCheckInfo({
            found: true,
            role:
              rawRole === 'SUPER_ADMIN' && !isPrimaryOwner ? 'ADMIN' : rawRole,
          });
          setCheckingEmail(false);
          return;
        }

        const { data: ambData } = await supabase
          .from('ambassador')
          .select('is_registered')
          .eq('email', cleanEmail)
          .maybeSingle();

        if (ambData) {
          setEmailCheckInfo({
            found: true,
            role: ambData.is_registered ? 'AMBASSADOR' : 'INVITED AMBASSADOR',
          });
          setCheckingEmail(false);
          return;
        }

        setEmailCheckInfo({ found: false });
      } catch {
        setEmailCheckInfo(null);
      } finally {
        setCheckingEmail(false);
      }
    }, 350);

    return () => clearTimeout(timer);
  }, [newEmail, isPrimaryOwner]);

  const formatDate = (dateStr?: string | null) => {
    if (!dateStr) return 'N/A';
    try {
      return new Date(dateStr).toLocaleDateString();
    } catch {
      return 'N/A';
    }
  };

  const assignableRoles = isPrimaryOwner
    ? [
        { roleKey: 'STAFF', label: 'STAFF' },
        { roleKey: 'MANAGER', label: 'MANAGER' },
        { roleKey: 'ADMIN', label: 'ADMIN' },
        { roleKey: 'SUPER_ADMIN', label: 'SUPER ADMIN' },
      ]
    : [
        { roleKey: 'STAFF', label: 'STAFF' },
        { roleKey: 'MANAGER', label: 'MANAGER' },
        { roleKey: 'ADMIN', label: 'ADMIN' },
      ];

  const requiresRoleConfirmation =
    newRole === 'ADMIN' || newRole === 'SUPER_ADMIN';

  const handleAddStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEmail || !newName) return;

    const targetRole =
      newRole === 'SUPER_ADMIN' && !isPrimaryOwner ? 'ADMIN' : newRole;

    if (targetRole === 'ADMIN' && adminConfirmInput.trim() !== 'ADMIN') {
      return;
    }

    if (
      targetRole === 'SUPER_ADMIN' &&
      adminConfirmInput.trim() !== 'SUPER_ADMIN'
    ) {
      return;
    }

    setActionLoading(true);
    const cleanEmail = newEmail.trim().toLowerCase();
    const finalName = newName.trim();
    const now = new Date().toISOString();

    try {
      const { data: existingProfile, error: searchError } = await supabase
        .from('profiles')
        .select('id')
        .eq('email', cleanEmail)
        .maybeSingle();

      if (searchError) throw searchError;

      if (existingProfile?.id) {
        const { error: updateError } = await supabase
          .from('profiles')
          .update({
            name: finalName,
            role: targetRole,
            designation: newDesignation.trim() ? newDesignation.trim() : null,
            status: 'ACTIVE',
            hired_at: now,
            role_assigned_at: now,
            updated_at: now,
          })
          .eq('id', existingProfile.id);

        if (updateError) throw updateError;
      } else {
        const { error: insertError } = await supabase.from('profiles').insert([
          {
            name: finalName,
            email: cleanEmail,
            role: targetRole,
            designation: newDesignation.trim() ? newDesignation.trim() : null,
            status: 'ACTIVE',
            hired_at: now,
            role_assigned_at: now,
            updated_at: now,
          },
        ]);

        if (insertError) throw insertError;
      }

      if (onCloseAdd) onCloseAdd();
      setNewName('');
      setNewEmail('');
      setNewDesignation('');
      setNewRole('STAFF');
      setEmailCheckInfo(null);
      setAdminConfirmInput('');
      fetchStaff();
    } catch (err: any) {
      alert('Error: ' + err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleOpenChat = (staff: StaffMember, e: React.MouseEvent) => {
    e.stopPropagation();
    const recipientId = staff.id;

    if (onNavigateToTab) {
      onNavigateToTab('messages', {
        userId: recipientId,
        recipientId: recipientId,
        email: staff.email || '',
      });
    } else {
      const currentUrl = new URL(window.location.href);
      currentUrl.searchParams.set('tab', 'messages');
      currentUrl.searchParams.set('userId', recipientId);
      window.history.pushState({}, '', currentUrl.toString());
      window.dispatchEvent(new Event('popstate'));
    }
  };

  const handleSendMail = (staff: StaffMember, e: React.MouseEvent) => {
    e.stopPropagation();
    if (staff.email) {
      window.location.href = `mailto:${staff.email}`;
    }
  };

  const filteredStaff = staffList
    .filter((staff) => {
      if (!isPrimaryOwner && staff.role === 'SUPER_ADMIN') {
        return false;
      }
      const matchesSearch =
        staff.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        staff.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        staff.designation?.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesRole = roleFilter === 'ALL' || staff.role === roleFilter;
      return matchesSearch && matchesRole;
    })
    .sort((a, b) => {
      const aIsSelf = currentUserId !== null && a.id === currentUserId;
      const bIsSelf = currentUserId !== null && b.id === currentUserId;
      if (aIsSelf && !bIsSelf) return -1;
      if (!aIsSelf && bIsSelf) return 1;
      return 0;
    });

  const rolesList = isPrimaryOwner
    ? [
        { label: 'ALL ROLES', value: 'ALL' },
        { label: 'STAFF', value: 'STAFF' },
        { label: 'MANAGER', value: 'MANAGER' },
        { label: 'ADMIN', value: 'ADMIN' },
        { label: 'SUPER ADMIN', value: 'SUPER_ADMIN' },
      ]
    : [
        { label: 'ALL ROLES', value: 'ALL' },
        { label: 'STAFF', value: 'STAFF' },
        { label: 'MANAGER', value: 'MANAGER' },
        { label: 'ADMIN', value: 'ADMIN' },
      ];

  const isSubmitDisabled =
    actionLoading ||
    (newRole === 'ADMIN' && adminConfirmInput.trim() !== 'ADMIN') ||
    (newRole === 'SUPER_ADMIN' && adminConfirmInput.trim() !== 'SUPER_ADMIN');

  return (
    <div style={{ color: '#fff', width: '100%', boxSizing: 'border-box' }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '14px',
        }}
      >
        <div>
          <h2
            style={{
              fontSize: '14px',
              fontWeight: '800',
              letterSpacing: '1.2px',
              margin: 0,
              textTransform: 'uppercase',
              color: '#ffffff',
            }}
          >
            STAFF MANAGEMENT
          </h2>
          <span
            style={{
              fontSize: '10px',
              color: '#71717a',
              fontFamily: 'monospace',
              letterSpacing: '0.8px',
            }}
          >
            TOTAL MEMBERS: {filteredStaff.length}
          </span>
        </div>
      </div>

      <div className={`filter-expand-wrapper ${isFilterOpen ? 'open' : ''}`}>
        <div className="filter-expand-content">
          <div
            className="animate-fade-in no-scrollbar"
            style={{
              display: 'flex',
              gap: '8px',
              overflowX: 'auto',
              paddingBottom: '2px',
              alignItems: 'center',
            }}
          >
            {rolesList.map((item) => {
              const isActive = roleFilter === item.value;
              return (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => setRoleFilter(item.value)}
                  className="apple-button-press"
                  style={{
                    backgroundColor: isActive ? '#ffffff' : '#09090b',
                    color: isActive ? '#000000' : '#a1a1aa',
                    border: isActive
                      ? '1px solid #ffffff'
                      : '1px solid #27272a',
                    borderRadius: '20px',
                    padding: '6px 14px',
                    fontSize: '10px',
                    fontWeight: '700',
                    fontFamily: 'monospace',
                    letterSpacing: '0.5px',
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                    transition: 'all 0.25s cubic-bezier(0.16, 1, 0.3, 1)',
                  }}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {loading ? (
        <div
          style={{
            fontSize: '11px',
            color: '#71717a',
            padding: '24px 0',
            textAlign: 'center',
            fontFamily: 'monospace',
          }}
        >
          LOADING STAFF DATA...
        </div>
      ) : filteredStaff.length === 0 ? (
        <div
          style={{
            textAlign: 'center',
            padding: '24px',
            color: '#71717a',
            fontSize: '11px',
            fontFamily: 'monospace',
            backgroundColor: '#09090b',
            border: '1px solid #1f1f23',
            borderRadius: '8px',
          }}
        >
          NO STAFF MEMBERS FOUND.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {filteredStaff.map((staff) => {
            const isSelfCard =
              currentUserId !== null && staff.id === currentUserId;
            const isInactive =
              staff.status === 'INACTIVE' || staff.status === 'BLOCKED';
            const hasDesignation = Boolean(
              staff.designation && staff.designation.trim()
            );
            const displayRole = staff.role.replace(/_/g, ' ');

            return (
              <div
                key={staff.id}
                style={{
                  backgroundColor: '#09090b',
                  border: isSelfCard
                    ? '1px solid #27272a'
                    : '1px solid #1f1f23',
                  borderRadius: '12px',
                  padding: '14px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px',
                  boxSizing: 'border-box',
                  opacity: isInactive ? 0.6 : 1,
                  transition:
                    'border-color 0.2s ease, background-color 0.2s ease',
                }}
              >
                <div
                  onClick={() => setBottomSheetStaff(staff)}
                  style={{
                    display: 'flex',
                    gap: '12px',
                    alignItems: 'flex-start',
                    cursor: 'pointer',
                  }}
                  title="Click to view full profile & manage staff"
                >
                  {staff.avatar_url ? (
                    <img
                      src={staff.avatar_url}
                      alt={staff.name}
                      style={{
                        width: '42px',
                        height: '42px',
                        borderRadius: '50%',
                        objectFit: 'cover',
                        border: '1px solid #27272a',
                        flexShrink: 0,
                      }}
                    />
                  ) : (
                    <div
                      style={{
                        width: '42px',
                        height: '42px',
                        borderRadius: '50%',
                        backgroundColor: '#18181b',
                        border: '1px solid #27272a',
                        color: '#fff',
                        fontSize: '13px',
                        fontWeight: 'bold',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                        fontFamily: 'monospace',
                      }}
                    >
                      {staff.name
                        ? staff.name.slice(0, 2).toUpperCase()
                        : 'ST'}
                    </div>
                  )}

                  <div
                    style={{
                      flex: 1,
                      minWidth: 0,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '2px',
                    }}
                  >
                    <div
                      style={{
                        fontSize: '15px',
                        fontWeight: '800',
                        color: '#ffffff',
                        lineHeight: '1.2',
                        wordBreak: 'break-word',
                        fontFamily: 'system-ui, -apple-system, sans-serif',
                        letterSpacing: '0.2px',
                      }}
                    >
                      {staff.name || 'UNNAMED STAFF'}
                    </div>

                    <div
                      style={{
                        fontSize: '11px',
                        fontWeight: '600',
                        color: hasDesignation ? '#d4d4d8' : '#52525b',
                        fontFamily: 'system-ui, -apple-system, sans-serif',
                      }}
                    >
                      {hasDesignation
                        ? staff.designation
                        : 'No Designation Set'}
                    </div>

                    <div
                      style={{
                        fontSize: '11px',
                        color: '#a1a1aa',
                        fontFamily: 'monospace',
                        wordBreak: 'break-all',
                        overflowWrap: 'anywhere',
                        lineHeight: '1.3',
                        marginTop: '1px',
                      }}
                    >
                      {staff.email}
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                        marginTop: '3px',
                      }}
                    >
                      <span
                        style={{
                          display: 'inline-block',
                          backgroundColor: '#121215',
                          color:
                            isPrimaryOwner && staff.role === 'SUPER_ADMIN'
                              ? '#38bdf8'
                              : '#a1a1aa',
                          border:
                            isPrimaryOwner && staff.role === 'SUPER_ADMIN'
                              ? '1px solid #0284c7'
                              : '1px solid #27272a',
                          borderRadius: '4px',
                          padding: '1px 6px',
                          fontSize: '8px',
                          fontWeight: '700',
                          fontFamily: 'monospace',
                          letterSpacing: '0.5px',
                        }}
                      >
                        {displayRole}
                      </span>

                      {isSelfCard && (
                        <span
                          style={{
                            display: 'inline-block',
                            backgroundColor: '#0c1924',
                            color: '#38bdf8',
                            border: '1px solid #0369a1',
                            borderRadius: '4px',
                            padding: '1px 6px',
                            fontSize: '8px',
                            fontWeight: '700',
                            fontFamily: 'monospace',
                            letterSpacing: '0.5px',
                          }}
                        >
                          YOU
                        </span>
                      )}

                      {isPrimaryOwner && staff.is_owner && (
                        <span
                          style={{
                            display: 'inline-block',
                            backgroundColor: '#1c1917',
                            color: '#f59e0b',
                            border: '1px solid #b45309',
                            borderRadius: '4px',
                            padding: '1px 6px',
                            fontSize: '8px',
                            fontWeight: '700',
                            fontFamily: 'monospace',
                            letterSpacing: '0.5px',
                          }}
                        >
                          OWNER
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {!isSelfCard && (
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'flex-end',
                      alignItems: 'center',
                      gap: '16px',
                      marginTop: '2px',
                    }}
                  >
                    <button
                      type="button"
                      onClick={(e) => handleOpenChat(staff, e)}
                      title="Direct Message"
                      style={{
                        backgroundColor: 'transparent',
                        border: 'none',
                        padding: '4px',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        filter: 'brightness(0) invert(1)',
                      }}
                    >
                      <MessageIcon style={{ width: '16px', height: '16px' }} />
                    </button>

                    <button
                      type="button"
                      onClick={(e) => handleSendMail(staff, e)}
                      title="Send Email"
                      style={{
                        backgroundColor: 'transparent',
                        border: 'none',
                        padding: '4px',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        filter: 'brightness(0) invert(1)',
                      }}
                    >
                      <EmailIcon style={{ width: '16px', height: '16px' }} />
                    </button>
                  </div>
                )}

                <div
                  style={{
                    height: '1px',
                    backgroundColor: '#18181b',
                    width: '100%',
                  }}
                />

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(3, 1fr)',
                    gap: '4px',
                  }}
                >
                  <div style={{ textAlign: 'left' }}>
                    <div
                      style={{
                        fontSize: '8px',
                        color: '#52525b',
                        fontFamily: 'monospace',
                        textTransform: 'uppercase',
                        letterSpacing: '0.5px',
                      }}
                    >
                      JOINED
                    </div>
                    <div
                      style={{
                        fontSize: '10px',
                        color: '#a1a1aa',
                        fontFamily: 'monospace',
                        marginTop: '2px',
                      }}
                    >
                      {formatDate(staff.created_at)}
                    </div>
                  </div>

                  <div style={{ textAlign: 'center' }}>
                    <div
                      style={{
                        fontSize: '8px',
                        color: '#52525b',
                        fontFamily: 'monospace',
                        textTransform: 'uppercase',
                        letterSpacing: '0.5px',
                      }}
                    >
                      HIRED AT
                    </div>
                    <div
                      style={{
                        fontSize: '10px',
                        color: '#a1a1aa',
                        fontFamily: 'monospace',
                        marginTop: '2px',
                      }}
                    >
                      {formatDate(staff.hired_at)}
                    </div>
                  </div>

                  <div style={{ textAlign: 'right' }}>
                    <div
                      style={{
                        fontSize: '8px',
                        color: '#52525b',
                        fontFamily: 'monospace',
                        textTransform: 'uppercase',
                        letterSpacing: '0.5px',
                      }}
                    >
                      UPDATED AT
                    </div>
                    <div
                      style={{
                        fontSize: '10px',
                        color: '#a1a1aa',
                        fontFamily: 'monospace',
                        marginTop: '2px',
                      }}
                    >
                      {formatDate(staff.updated_at)}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {bottomSheetStaff && (
        <StaffBottomSheet
          staff={bottomSheetStaff}
          onClose={() => setBottomSheetStaff(null)}
          onUpdateSuccess={() => {
            fetchStaff();
            setBottomSheetStaff(null);
          }}
        />
      )}

      {isAddOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.85)',
            backdropFilter: 'blur(6px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '16px',
          }}
        >
          <div
            style={{
              backgroundColor: '#09090b',
              border: '1px solid #27272a',
              borderRadius: '16px',
              padding: '20px',
              width: '100%',
              maxWidth: '360px',
              boxSizing: 'border-box',
            }}
          >
            <h3
              style={{
                margin: '0 0 16px 0',
                fontSize: '12px',
                fontWeight: '800',
                letterSpacing: '1px',
                color: '#fff',
                textTransform: 'uppercase',
                fontFamily: 'monospace',
              }}
            >
              APPOINT MEMBER
            </h3>

            <form
              onSubmit={handleAddStaff}
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '12px',
              }}
            >
              <div>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: '4px',
                  }}
                >
                  <label
                    style={{
                      fontSize: '9px',
                      color: '#71717a',
                      fontFamily: 'monospace',
                      textTransform: 'uppercase',
                    }}
                  >
                    EMAIL
                  </label>
                  {checkingEmail && (
                    <span
                      style={{
                        fontSize: '8px',
                        color: '#a1a1aa',
                        fontFamily: 'monospace',
                      }}
                    >
                      CHECKING...
                    </span>
                  )}
                  {!checkingEmail && emailCheckInfo && (
                    <span
                      style={{
                        fontSize: '8px',
                        fontWeight: '700',
                        fontFamily: 'monospace',
                        color: emailCheckInfo.found ? '#f59e0b' : '#10b981',
                      }}
                    >
                      {emailCheckInfo.found
                        ? `${emailCheckInfo.role} (OVERRIDE)`
                        : 'NEW ACCOUNT'}
                    </span>
                  )}
                </div>
                <input
                  type="email"
                  placeholder="name@company.com"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  required
                  style={{
                    width: '100%',
                    backgroundColor: '#121215',
                    border: '1px solid #27272a',
                    borderRadius: '8px',
                    color: '#fff',
                    padding: '10px 12px',
                    fontSize: '12px',
                    fontFamily: 'monospace',
                    outline: 'none',
                    boxSizing: 'border-box',
                  }}
                />
              </div>

              <div>
                <label
                  style={{
                    display: 'block',
                    fontSize: '9px',
                    color: '#71717a',
                    fontFamily: 'monospace',
                    marginBottom: '4px',
                    textTransform: 'uppercase',
                  }}
                >
                  FULL NAME
                </label>
                <input
                  type="text"
                  placeholder="e.g. Md Toha Ali"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  required
                  style={{
                    width: '100%',
                    backgroundColor: '#121215',
                    border: '1px solid #27272a',
                    borderRadius: '8px',
                    color: '#fff',
                    padding: '10px 12px',
                    fontSize: '12px',
                    fontFamily: 'monospace',
                    outline: 'none',
                    boxSizing: 'border-box',
                  }}
                />
              </div>

              <div>
                <label
                  style={{
                    display: 'block',
                    fontSize: '9px',
                    color: '#71717a',
                    fontFamily: 'monospace',
                    marginBottom: '4px',
                    textTransform: 'uppercase',
                  }}
                >
                  DESIGNATION
                </label>
                <input
                  type="text"
                  placeholder="e.g. Operations Lead"
                  value={newDesignation}
                  onChange={(e) => setNewDesignation(e.target.value)}
                  style={{
                    width: '100%',
                    backgroundColor: '#121215',
                    border: '1px solid #27272a',
                    borderRadius: '8px',
                    color: '#fff',
                    padding: '10px 12px',
                    fontSize: '12px',
                    fontFamily: 'monospace',
                    outline: 'none',
                    boxSizing: 'border-box',
                  }}
                />
              </div>

              <div>
                <label
                  style={{
                    display: 'block',
                    fontSize: '9px',
                    color: '#71717a',
                    fontFamily: 'monospace',
                    marginBottom: '6px',
                    textTransform: 'uppercase',
                  }}
                >
                  ROLE
                </label>
                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                  {assignableRoles.map((item) => {
                    const isSelected = newRole === item.roleKey;
                    const isHighRole =
                      item.roleKey === 'ADMIN' ||
                      item.roleKey === 'SUPER_ADMIN';
                    return (
                      <button
                        key={item.roleKey}
                        type="button"
                        onClick={() => {
                          setNewRole(item.roleKey);
                          if (
                            item.roleKey !== 'ADMIN' &&
                            item.roleKey !== 'SUPER_ADMIN'
                          ) {
                            setAdminConfirmInput('');
                          }
                        }}
                        style={{
                          flex: '1 1 45%',
                          backgroundColor: isSelected
                            ? 'rgba(255, 255, 255, 0.08)'
                            : '#121215',
                          color: isSelected
                            ? isHighRole
                              ? '#f87171'
                              : '#ffffff'
                            : '#71717a',
                          border: isSelected
                            ? isHighRole
                              ? '1px solid #ef4444'
                              : '1px solid #ffffff'
                            : '1px solid #27272a',
                          borderRadius: '50px',
                          padding: '8px 0',
                          fontSize: '10px',
                          fontWeight: '700',
                          fontFamily: 'monospace',
                          cursor: 'pointer',
                          transition: 'all 0.15s ease',
                          textAlign: 'center',
                        }}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {requiresRoleConfirmation && (
                <div>
                  <label
                    style={{
                      display: 'block',
                      fontSize: '9px',
                      color: '#ef4444',
                      fontFamily: 'monospace',
                      marginBottom: '4px',
                      textTransform: 'uppercase',
                      fontWeight: 'bold',
                    }}
                  >
                    TYPE "{newRole}" TO CONFIRM
                  </label>
                  <input
                    type="text"
                    placeholder={newRole}
                    value={adminConfirmInput}
                    onChange={(e) => setAdminConfirmInput(e.target.value)}
                    style={{
                      width: '100%',
                      backgroundColor: 'rgba(239, 68, 68, 0.05)',
                      border: '1px solid #ef4444',
                      borderRadius: '8px',
                      color: '#ffffff',
                      padding: '10px 12px',
                      fontSize: '11px',
                      fontFamily: 'monospace',
                      outline: 'none',
                      boxSizing: 'border-box',
                      letterSpacing: '1px',
                    }}
                  />
                </div>
              )}

              <div style={{ display: 'flex', gap: '8px', marginTop: '6px' }}>
                <button
                  type="submit"
                  disabled={isSubmitDisabled}
                  style={{
                    flex: 1,
                    backgroundColor: isSubmitDisabled
                      ? 'rgba(255, 255, 255, 0.1)'
                      : '#ffffff',
                    color: isSubmitDisabled ? '#71717a' : '#000000',
                    border: 'none',
                    borderRadius: '8px',
                    padding: '12px',
                    fontWeight: 'bold',
                    fontSize: '11px',
                    fontFamily: 'monospace',
                    cursor: isSubmitDisabled ? 'not-allowed' : 'pointer',
                    letterSpacing: '0.5px',
                    transition: 'all 0.15s ease',
                  }}
                >
                  {actionLoading ? 'APPOINTING...' : 'CONFIRM'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (onCloseAdd) onCloseAdd();
                    setEmailCheckInfo(null);
                    setAdminConfirmInput('');
                  }}
                  style={{
                    flex: 1,
                    backgroundColor: 'transparent',
                    color: '#a1a1aa',
                    border: '1px solid #27272a',
                    borderRadius: '8px',
                    padding: '12px',
                    fontSize: '11px',
                    fontFamily: 'monospace',
                    cursor: 'pointer',
                  }}
                >
                  CANCEL
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
