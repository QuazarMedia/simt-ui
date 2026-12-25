package app.simt.ui.features.update

/**
 * Outcome of an update availability check.
 */
public sealed interface UpdateCheckResult {
    /** The store offers a newer version for this installation. */
    public data object Available : UpdateCheckResult

    /**
     * The store answered and offers no update this installation can take:
     * there is no newer version, or the platform update flow is not allowed
     * for it.
     */
    public data object NoUpdate : UpdateCheckResult

    /**
     * The check could not establish an answer (it failed, or the store
     * reported an unknown or in-progress state). Keep what was known before
     * and check again later.
     */
    public data object Unavailable : UpdateCheckResult
}

/**
 * Checks whether an update for the host application is available and starts
 * the platform update flow when the user confirms.
 *
 * Implementations own the platform update machinery and must be safe to call
 * from any coroutine: they report failures as results instead of throwing
 * (cancellation of the calling coroutine still propagates), and they degrade
 * to [UpdateCheckResult.Unavailable] when the platform update service is not
 * usable (sideloaded installation, store outage). [UpdateAvailableDialog] is
 * the UI counterpart of this contract: show it when [checkForUpdate] returns
 * [UpdateCheckResult.Available] and call [startUpdateFlow] from its update
 * action.
 */
public interface UpdateChecker {
    /**
     * Checks whether an update is available.
     *
     * @return [UpdateCheckResult.Available] when a newer version can be
     *   installed, [UpdateCheckResult.NoUpdate] when the store says there is
     *   none to install, [UpdateCheckResult.Unavailable] when it could not
     *   say.
     */
    public suspend fun checkForUpdate(): UpdateCheckResult

    /**
     * Starts the platform update flow (for example the Play in-app update
     * UI).
     *
     * @param activityProvider Supplies the host activity; the flow is a no-op
     *   when it returns null.
     */
    public fun startUpdateFlow(activityProvider: () -> Any?)
}
