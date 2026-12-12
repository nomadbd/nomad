import { useState } from 'react';
import { useProfileController } from '@/components/profile/useProfileController';
import ProfileHeader from '@/components/profile/ProfileHeader';
import OrderHistory from '@/components/order/OrderHistory';
import ImageCropModal from '@/components/ui/ImageCropModal';
import CustomerSettings from '@/components/profile/customer/CustomerSettings';
import CustomerProfileSheet from '@/components/profile/customer/CustomerProfileSheet';
import DeleteAccountModal from '@/components/profile/customer/DeleteAccountModal';
import AmbassadorSection from '@/components/profile/ambassador/AmbassadorSection';
import AmbassadorSettings from '@/components/profile/ambassador/AmbassadorSettings';
import AmbassadorProfileSheet from '@/components/profile/ambassador/AmbassadorProfileSheet';

export default function ProfilePage() {
  const {
    profile,
    ambassadorData,
    loading,
    isAmbassador,
    isAmbassadorActive,
    togglePortalMode,
    activeView,
    handleSetActiveView,
    avatarUrl,
    currentSlug,
    payoutMethod,
    setPayoutMethod,
    currentPayoutDetails,
    getInitials,
    avatar,
    customerSettings,
    ambassadorSettings,
  } = useProfileController();

  const [isDetailsSheetOpen, setIsDetailsSheetOpen] = useState(false);

  const activeSettings = isAmbassadorActive
    ? ambassadorSettings
    : customerSettings;

  return (
    <div
      style={{
        minHeight: '100vh',
        backgroundColor: '#000000',
        color: '#FFFFFF',
        paddingBottom: '40px',
      }}
    >
      <input
        ref={avatar.fileInputRef}
        type="file"
        accept="image/*"
        onChange={avatar.handleFileSelect}
        style={{ display: 'none' }}
      />

      {activeView === 'profile' ? (
        <>
          <ProfileHeader
            profile={profile}
            avatarUrl={avatarUrl}
            isAmbassador={isAmbassador}
            isAmbassadorActive={isAmbassadorActive}
            togglePortalMode={togglePortalMode}
            getInitials={getInitials}
            onChangeView={(view) => {
              if (view === 'settings' || view === 'profile') {
                handleSetActiveView(view);
              }
            }}
            onOpenProfileDetails={() => setIsDetailsSheetOpen(true)}
            loading={loading}
          />

          <div
            style={{
              paddingTop: '72px',
              paddingLeft: '16px',
              paddingRight: '16px',
              maxWidth: '540px',
              margin: '0 auto',
            }}
          >
            {isAmbassadorActive ? (
              <AmbassadorSection
                ambassadorData={ambassadorData}
                profile={profile}
              />
            ) : (
              <OrderHistory userId={profile?.id} />
            )}
          </div>

          {isAmbassadorActive ? (
            <AmbassadorProfileSheet
              isOpen={isDetailsSheetOpen}
              onClose={() => setIsDetailsSheetOpen(false)}
              profile={profile}
              ambassadorData={ambassadorData}
              avatarUrl={avatarUrl}
              getInitials={getInitials}
            />
          ) : (
            <CustomerProfileSheet
              isOpen={isDetailsSheetOpen}
              onClose={() => setIsDetailsSheetOpen(false)}
              profile={profile}
              getInitials={getInitials}
            />
          )}
        </>
      ) : isAmbassadorActive ? (
        <AmbassadorSettings
          profile={profile}
          avatarUrl={avatarUrl}
          uploadingAvatar={avatar.uploadingAvatar}
          avatarFeedback={avatar.avatarFeedback}
          clearAvatarFeedback={() => avatar.setAvatarFeedback(null)}
          fileInputRef={avatar.fileInputRef}
          newName={ambassadorSettings.newName}
          newEmail={ambassadorSettings.newEmail}
          currentPassword={ambassadorSettings.currentPassword}
          setCurrentPassword={ambassadorSettings.setCurrentPassword}
          newPassword={ambassadorSettings.newPassword}
          currentSlug={currentSlug}
          newSlug={ambassadorSettings.newSlug}
          setNewSlug={ambassadorSettings.setNewSlug}
          payoutMethod={payoutMethod}
          setPayoutMethod={setPayoutMethod}
          currentPayoutDetails={currentPayoutDetails}
          newPayoutNumber={ambassadorSettings.newPayoutNumber}
          setNewPayoutNumber={ambassadorSettings.setNewPayoutNumber}
          setNewName={ambassadorSettings.setNewName}
          setNewEmail={ambassadorSettings.setNewEmail}
          setNewPassword={ambassadorSettings.setNewPassword}
          getInitials={getInitials}
          handleDeleteAvatar={avatar.handleDeleteAvatar}
          handleUpdate={ambassadorSettings.handleUpdate}
          handleSignOut={ambassadorSettings.handleSignOut}
          setShowConfirm={ambassadorSettings.setShowConfirm}
          onChangeView={handleSetActiveView}
          settingsFeedback={ambassadorSettings.settingsFeedback}
          clearSettingsFeedback={() =>
            ambassadorSettings.setSettingsFeedback(null)
          }
          fieldErrors={ambassadorSettings.fieldErrors}
          clearFieldError={(field) =>
            ambassadorSettings.setFieldErrors((prev) => ({
              ...prev,
              [field]: undefined,
            }))
          }
          loading={loading}
        />
      ) : (
        <CustomerSettings
          profile={profile}
          newName={customerSettings.newName}
          newEmail={customerSettings.newEmail}
          currentPassword={customerSettings.currentPassword}
          setCurrentPassword={customerSettings.setCurrentPassword}
          newPassword={customerSettings.newPassword}
          setNewName={customerSettings.setNewName}
          setNewEmail={customerSettings.setNewEmail}
          setNewPassword={customerSettings.setNewPassword}
          handleUpdate={customerSettings.handleUpdate}
          handleSignOut={customerSettings.handleSignOut}
          setShowConfirm={customerSettings.setShowConfirm}
          onChangeView={handleSetActiveView}
          settingsFeedback={customerSettings.settingsFeedback}
          clearSettingsFeedback={() =>
            customerSettings.setSettingsFeedback(null)
          }
          fieldErrors={customerSettings.fieldErrors}
          clearFieldError={(field) =>
            customerSettings.setFieldErrors((prev) => ({
              ...prev,
              [field]: undefined,
            }))
          }
          loading={loading}
        />
      )}

      <DeleteAccountModal
        isOpen={activeSettings.showConfirm}
        deleteConfirmPassword={activeSettings.deleteConfirmPassword}
        deleteAccountError={activeSettings.deleteAccountError}
        deletingAccount={activeSettings.deletingAccount}
        onPasswordChange={activeSettings.setDeleteConfirmPassword}
        onCancel={() => {
          activeSettings.setShowConfirm(false);
          activeSettings.setDeleteAccountError(null);
          activeSettings.setDeleteConfirmPassword('');
        }}
        onConfirm={activeSettings.handleDeleteAccount}
      />

      <ImageCropModal
        isOpen={avatar.cropModalOpen}
        selectedImageSrc={avatar.selectedImageSrc}
        isAmbassadorActive={isAmbassadorActive}
        onClose={() => avatar.setCropModalOpen(false)}
        onApply={avatar.handleApplyCropAndUpload}
      />
    </div>
  );
}
