// The red box for a failed request, with "Provo përsëri" when trying again can help.
export default function ErrorBox({
  children,
  onRetry,
  className = 'mt-5',
  buttonClass = 'ml-2 underline',
}) {
  return (
    <div role="alert" className={`error-box ${className}`}>
      {children}{' '}
      {onRetry && (
        <button type="button" className={buttonClass} onClick={onRetry}>
          Provo përsëri
        </button>
      )}
    </div>
  )
}
