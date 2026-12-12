import { useState, useEffect } from 'react';
import OrderHistory from '@/components/orders/OrderHistory';
import ProfileHeader from '@/components/profile/ProfileHeader';
import NotificationsView from '@/components/profile/NotificationsView';
import CommunicationView from '@/components/profile/CommunicationView';
import ImageCropModal from '@/components/ui/ImageCropModal';
import CustomerSettings from '@/components/profile/customer/CustomerSettings';
import CustomerProfileSheet from '@/components/profile/customer/CustomerProfileSheet';
import DeleteAccountModal from '@/components/profile/customer/DeleteAccountModal';
import AmbassadorSection from '@/components/profile/ambassador/AmbassadorSection';
import AmbassadorSettings from '@/components/profile/ambassador/AmbassadorSettings';
import AmbassadorProfileSheet from '@/components/profile/ambassador/AmbassadorProfileSheet';
import { getInitials } from '@/components/profile/profileTypes';
import { useProfileController } from '@/components/profile/useProfileController';

export default function ProfilePage() {
  const ctrl = useProfileController();
  const [isDetailsSheetOpen, setIsDetailsSheetOpen] = useState(false);
  const [contentVisible, setContentVisible] = useState(false);

  const currentView = ctrl.activeView ?? ctrl.view ?? 'profile';
  const setView = ctrl.handleSetActiveView ?? ctrl.changeView ?? (() => {});
  const activeSettings = ctrl.isAmbassadorActive
    ? ctrl.ambassadorSettings ?? ctrl
    : ctrl.customerSettings ?? ctrl;

  const sectionKey = `${currentView}-${ctrl.loading ? 'loading' : 'ready'}-${
    ctrl.isAmbassadorActive ? 'ambassador' : 'customer'
  }`;

  useEffect(() => {
    setContentVisible(false);
    const frame = requestAnimationFrame(() => {
      setContentVisible(true);
    });
    return () => cancelAnimationFrame(frame);
  }, [sectionKey]);

  return (
    <div
      style={{
        backgroundColor: '#000',
        minHeight: '100vh',
        color: '#fff',
        padding:
          currentView === 'notifications' || currentView === 'communication'
            ? '0'
            : '40px 20px',
        fontFamily: "'Inter', sans-serif",
        width: '100%',
        boxSizing: 'border-box',
      }}
    >
      <input
        type="file"
        ref={ctrl.avatar?.fileInputRef ?? ctrl.fileInputRef}
        onChange={ctrl.avatar?.handleFileSelect ?? ctrl.handleFileSelect}
        accept="image/*"
        style={{ display: 'none' }}
      />

      <DeleteAccountModal
        isOpen={activeSettings.showConfirm}
        deleteConfirmPassword={activeSettings.deleteConfirmPassword}
        deleteAccountError={activeSettings.deleteAccountError}
        deletingAccount={activeSettings.deletingAccount}
        onPasswordChange={(value) => {
          activeSettings.setDeleteConfirmPassword(value);
          if (activeSettings.deleteAccountError) {
            activeSettings.setDeleteAccountError(null);
          }
        }}
        onCancel={() => {
          activeSettings.setShowConfirm(false);
          activeSettings.setDeleteConfirmPassword('');
          activeSettings.setDeleteAccountError(null);
        }}
        onConfirm={activeSettings.handleDeleteAccount}
      />

      <ImageCropModal
        isOpen={ctrl.avatar?.cropModalOpen ?? ctrl.cropModalOpen}
        selectedImageSrc={
          ctrl.avatar?.selectedImageSrc ?? ctrl.selectedImageSrc
        }
        isAmbassadorActive={ctrl.isAmbassadorActive}
        onClose={() =>
          (ctrl.avatar?.setCropModalOpen ?? ctrl.setCropModalOpen)?.(false)
        }
        onApply={
          ctrl.avatar?.handleApplyCropAndUpload ?? ctrl.handleApplyCropAndUpload
        }
      />

      {ctrl.isAmbassadorActive ? (
        <AmbassadorProfileSheet
          isOpen={isDetailsSheetOpen}
          onClose={() => setIsDetailsSheetOpen(false)}
          profile={ctrl.profile}
          ambassadorData={ctrl.ambassadorData}
          avatarUrl={ctrl.avatarUrl}
          getInitials={getInitials}
        />
      ) : (
        <CustomerProfileSheet
          isOpen={isDetailsSheetOpen}
          onClose={() => setIsDetailsSheetOpen(false)}
          profile={ctrl.profile}
          getInitials={getInitials}
        />
      )}

      <div
        key={sectionKey}
        style={{
          width: '100%',
          opacity: contentVisible ? 1 : 0,
          transform: contentVisible ? 'translateY(0px)' : 'translateY(8px)',
          transition:
            'opacity 200ms cubic-bezier(0.22, 1, 0.36, 1), transform 220ms cubic-bezier(0.22, 1, 0.36, 1)',
          willChange: 'opacity, transform',
        }}
      >
        {currentView === 'notifications' ? (
          <NotificationsView
            userId={ctrl.profile?.id}
            targetAudience={['CUSTOMER', 'ALL', 'SPECIFIC']}
            onBack={() => {
              setView('profile');
              ctrl.fetchUnreadCounts?.();
            }}
          />
        ) : currentView === 'communication' ? (
          <CommunicationView
            userId={ctrl.profile?.id}
            userEmail={ctrl.profile?.email}
            onBack={() => {
              setView('profile');
              ctrl.fetchUnreadCounts?.();
            }}
          />
        ) : currentView === 'settings' ? (
          ctrl.isAmbassadorActive ? (
            <AmbassadorSettings
              profile={ctrl.profile}
              avatarUrl={ctrl.avatarUrl}
              uploadingAvatar={
                ctrl.avatar?.uploadingAvatar ?? ctrl.uploadingAvatar
              }
              avatarFeedback={ctrl.avatar?.avatarFeedback ?? ctrl.avatarFeedback}
              clearAvatarFeedback={() =>
                (ctrl.avatar?.setAvatarFeedback ?? ctrl.setAvatarFeedback)?.(
                  null
                )
              }
              fileInputRef={ctrl.avatar?.fileInputRef ?? ctrl.fileInputRef}
              newName={activeSettings.newName}
              newEmail={activeSettings.newEmail}
              currentPassword={activeSettings.currentPassword}
              setCurrentPassword={activeSettings.setCurrentPassword}
              newPassword={activeSettings.newPassword}
              currentSlug={ctrl.currentSlug}
              newSlug={activeSettings.newSlug}
              setNewSlug={activeSettings.setNewSlug}
              payoutMethod={ctrl.payoutMethod}
              setPayoutMethod={ctrl.setPayoutMethod}
              currentPayoutDetails={ctrl.currentPayoutDetails}
              newPayoutNumber={activeSettings.newPayoutNumber}
              setNewPayoutNumber={activeSettings.setNewPayoutNumber}
              setNewName={activeSettings.setNewName}
              setNewEmail={activeSettings.setNewEmail}
              setNewPassword={activeSettings.setNewPassword}
              getInitials={getInitials}
              handleDeleteAvatar={
                ctrl.avatar?.handleDeleteAvatar ?? ctrl.handleDeleteAvatar
              }
              handleUpdate={activeSettings.handleUpdate}
              handleSignOut={activeSettings.handleSignOut}
              setShowConfirm={activeSettings.setShowConfirm}
              onChangeView={setView}
              settingsFeedback={activeSettings.settingsFeedback}
              clearSettingsFeedback={() =>
                activeSettings.setSettingsFeedback(null)
              }
              fieldErrors={activeSettings.fieldErrors}
              clearFieldError={(field) =>
                activeSettings.setFieldErrors((previous: any) => ({
                  ...previous,
                  [field]: undefined,
                }))
              }
              loading={ctrl.loading}
            />
          ) : (
            <CustomerSettings
              profile={ctrl.profile}
              newName={activeSettings.newName}
              newEmail={activeSettings.newEmail}
              currentPassword={activeSettings.currentPassword}
              setCurrentPassword={activeSettings.setCurrentPassword}
              newPassword={activeSettings.newPassword}
              setNewName={activeSettings.setNewName}
              setNewEmail={activeSettings.setNewEmail}
              setNewPassword={activeSettings.setNewPassword}
              handleUpdate={activeSettings.handleUpdate}
              handleSignOut={activeSettings.handleSignOut}
              setShowConfirm={activeSettings.setShowConfirm}
              onChangeView={setView}
              settingsFeedback={activeSettings.settingsFeedback}
              clearSettingsFeedback={() =>
                activeSettings.setSettingsFeedback(null)
              }
              fieldErrors={activeSettings.fieldErrors}
              clearFieldError={(field) =>
                activeSettings.setFieldErrors((previous: any) => ({
                  ...previous,
                  [field]: undefined,
                }))
              }
              loading={ctrl.loading}
            />
          )
        ) : (
          <>
            <ProfileHeader
              profile={ctrl.profile}
              avatarUrl={ctrl.avatarUrl}
              isAmbassador={ctrl.isAmbassador}
              isAmbassadorActive={ctrl.isAmbassadorActive}
              togglePortalMode={ctrl.togglePortalMode}
              getInitials={getInitials}
              onChangeView={setView}
              onOpenProfileDetails={() => setIsDetailsSheetOpen(true)}
              onOpenNotifications={() => setView('notifications')}
              onOpenCommunication={() => setView('communication')}
              unreadMessagesCount={ctrl.unreadMessagesCount}
              unreadNotifCount={ctrl.unreadNotifCount}
              hasUnreadNotif={(ctrl.unreadNotifCount ?? 0) > 0}
              loading={ctrl.loading}
            />

            {!ctrl.loading &&
              (ctrl.portalMode === 'ambassador' && ctrl.isAmbassador ? (
                <AmbassadorSection
                  ambassadorData={ctrl.ambassadorData}
                  profile={ctrl.profile}
                />
              ) : (
                <div
                  style={{
                    marginTop: '20px',
                    borderTop: '1px solid #111',
                    paddingTop: '10px',
                  }}
                >
                  <OrderHistory userId={ctrl.profile?.id} />
                </div>
              ))}
          </>
        )}
      </div>
    </div>
  );
}
