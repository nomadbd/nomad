import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import ImageCropModal from '@/components/ui/ImageCropModal';
import ProfileHeader from '@/components/profile/ProfileHeader';
import CustomerSettings from '@/components/profile/customer/CustomerSettings';
import CustomerProfileSheet from '@/components/profile/customer/CustomerProfileSheet';
import DeleteAccountModal from '@/components/profile/customer/DeleteAccountModal';
import OrderHistory from '@/components/orders/OrderHistory';
import NotificationsView from '@/components/profile/NotificationsView';
import CommunicationView from '@/components/profile/CommunicationView';
import PartnerSection from '@/components/profile/partners/PartnerSection';
import PartnerSettings from '@/components/profile/partners/PartnerSettings';
import PartnerProfileSheet from '@/components/profile/partners/PartnerProfileSheet';
import ProfileErrorBoundary from '@/components/profile/ProfileErrorBoundary';
import { getInitials } from '@/components/profile/profileTypes';
import { useProfileController } from '@/components/profile/useProfileController';

interface ProfilePageProps {
  initialTab?: 'profile' | 'notifications' | 'communication' | 'settings';
}

export default function ProfilePage({ initialTab }: ProfilePageProps) {
  const ctrl = useProfileController();
  const navigate = useNavigate();
  const [isDetailsSheetOpen, setIsDetailsSheetOpen] = useState(false);

  const currentView = ctrl.activeView ?? ctrl.view ?? 'profile';
  const setView = ctrl.handleSetActiveView ?? ctrl.changeView ?? (() => {});

  useEffect(() => {
    if (initialTab && currentView !== initialTab) {
      setView(initialTab);
    }
  }, [initialTab]);

  const isPartnerActive = ctrl.isPartnerActive ?? ctrl.isAmbassadorActive;
  const isPartner = ctrl.isPartner ?? ctrl.isAmbassador;
  const partnerMode = ctrl.partnerMode ?? ctrl.portalMode;
  const partnerData = ctrl.partnerData ?? ctrl.ambassadorData;
  const activeSettings = isPartnerActive
    ? ctrl.partnerSettings ?? ctrl.ambassadorSettings ?? ctrl
    : ctrl.customerSettings ?? ctrl;

  const isSubView =
    currentView === 'notifications' ||
    currentView === 'communication' ||
    currentView === 'settings';

  return (
    <ProfileErrorBoundary>
      <div
        style={{
          backgroundColor: '#000',
          height: currentView === 'settings' ? '100dvh' : 'auto',
          minHeight: '100dvh',
          overflow: currentView === 'settings' ? 'hidden' : 'visible',
          color: '#fff',
          paddingTop: isSubView ? '0' : 'calc(76px + env(safe-area-inset-top, 0px))',
          paddingRight: isSubView ? '0' : '20px',
          paddingBottom: isSubView ? '0' : '40px',
          paddingLeft: isSubView ? '0' : '20px',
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
          role={ctrl.profile?.role}
          isPartner={isPartner}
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
          isPartnerActive={isPartnerActive}
          isAmbassadorActive={isPartnerActive}
          onClose={() =>
            (ctrl.avatar?.setCropModalOpen ?? ctrl.setCropModalOpen)?.(false)
          }
          onApply={
            ctrl.avatar?.handleApplyCropAndUpload ?? ctrl.handleApplyCropAndUpload
          }
        />

        {isPartnerActive ? (
          <PartnerProfileSheet
            isOpen={isDetailsSheetOpen}
            onClose={() => setIsDetailsSheetOpen(false)}
            profile={ctrl.profile}
            partnerData={partnerData}
            ambassadorData={partnerData}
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
          style={{
            width: '100%',
            height: currentView === 'settings' ? '100%' : 'auto',
          }}
        >
          {currentView === 'notifications' ? (
            <NotificationsView
              userId={ctrl.profile?.id}
              targetAudience={['CUSTOMER', 'ALL', 'SPECIFIC']}
              onBack={() => {
                setView('profile');
                ctrl.fetchUnreadCounts?.();
                if (initialTab === 'notifications') {
                  navigate('/profile', { replace: true });
                }
              }}
            />
          ) : currentView === 'communication' ? (
            <CommunicationView
              userId={ctrl.profile?.id}
              userEmail={ctrl.profile?.email}
              onBack={() => {
                setView('profile');
                ctrl.fetchUnreadCounts?.();
                if (initialTab === 'communication') {
                  navigate('/profile', { replace: true });
                }
              }}
            />
          ) : currentView === 'settings' ? (
            isPartnerActive ? (
              <PartnerSettings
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
                checkingSlug={activeSettings.checkingSlug}
                isSlugTaken={activeSettings.isSlugTaken}
                slugCheckError={activeSettings.slugCheckError}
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
                clearFieldError={
                  activeSettings.clearFieldError ??
                  ((field) =>
                    activeSettings.setFieldErrors((previous: any) => ({
                      ...previous,
                      [field]: undefined,
                    })))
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
                clearFieldError={
                  activeSettings.clearFieldError ??
                  ((field) =>
                    activeSettings.setFieldErrors((previous: any) => ({
                      ...previous,
                      [field]: undefined,
                    })))
                }
                loading={ctrl.loading}
              />
            )
          ) : (
            <>
              <ProfileHeader
                profile={ctrl.profile}
                avatarUrl={ctrl.avatarUrl}
                isPartner={isPartner}
                isPartnerActive={isPartnerActive}
                isAmbassador={isPartner}
                isAmbassadorActive={isPartnerActive}
                togglePortalMode={ctrl.togglePortalMode}
                getInitials={getInitials}
                onChangeView={setView}
                onOpenProfileDetails={() => setIsDetailsSheetOpen(true)}
                onOpenNotifications={() => setView('notifications')}
                onOpenCommunication={() => setView('communication')}
                unreadMessagesCount={ctrl.unreadMessagesCount}
                loading={ctrl.loading}
              />

              {!ctrl.loading &&
                ((partnerMode === 'partner' || partnerMode === 'ambassador') &&
                isPartner ? (
                  <PartnerSection
                    partnerData={partnerData}
                    ambassadorData={partnerData}
                    profile={ctrl.profile}
                  />
                ) : (
                  <div
                    style={{
                      marginTop: '8px',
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
    </ProfileErrorBoundary>
  );
}
