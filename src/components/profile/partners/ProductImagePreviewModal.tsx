import { CloseIcon } from '../../icons';

interface ProductImagePreviewModalProps {
  imageUrl: string;
  onClose: () => void;
}

export default function ProductImagePreviewModal({
  imageUrl,
  onClose
}: ProductImagePreviewModalProps) {
  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.85)',
        zIndex: 99999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
        backdropFilter: 'blur(4px)'
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          position: 'relative',
          maxWidth: '90%',
          maxHeight: '90%',
          backgroundColor: '#121215',
          borderRadius: '16px',
          padding: '12px',
          border: '1px solid #27272a',
          boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.5)'
        }}
      >
        <button
          type="button"
          onClick={onClose}
          title="Close Preview"
          style={{
            position: 'absolute',
            top: '16px',
            right: '16px',
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            zIndex: 10,
            padding: '4px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            filter: 'drop-shadow(0px 2px 4px rgba(0,0,0,0.8))'
          }}
        >
          <CloseIcon size={24} color="#ffffff" />
        </button>

        <img
          src={imageUrl}
          alt="Product Full Preview"
          style={{
            maxWidth: '100%',
            maxHeight: '75vh',
            objectFit: 'contain',
            borderRadius: '12px',
            display: 'block'
          }}
        />
      </div>
    </div>
  );
}
