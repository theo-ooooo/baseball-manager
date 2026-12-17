'use client';
import { careerFetch, currentCareerSlot, switchCareerSlot } from './career-slot';
import { ChallengeCareer } from './challenge-career';
import { useSeriesDelegation } from '../matches/use-series-delegation';
import { SeriesDelegationPanel } from '../matches/series-delegation-panel';
import { RetiredPlayerProfile } from '../players/retired-player-profile';
import { useGameResources } from './use-game-resources';
import { useCareerSession } from './use-career-session';
import { UnemployedHome } from './unemployed-home';
import { managerOfferActionLabel } from './manager-offer-status';
import { MedicalPanel } from '../squad/medical-panel';
import { TradePanel } from '../market/trade-panel';
import { DraftPanel } from '../market/draft-panel';
import Link from 'next/link';
import { ManagerJobsPanel } from './manager-jobs-panel';
import { RecordsPanel } from '../players/career-records';
import { ManagerPanel } from './manager-panel';
import { CoachRecommendations } from '../squad/coach-recommendations';
import { isUnemployed } from '@dugout/shared/manager-career';
import { ReservePanel } from '../squad/reserve-panel';
import { useRouter } from 'next/navigation';
import { ClubProfile } from '../clubs/club-profile';
import { PlayerProfile } from '../players/player-profile';
import { useState, useEffect, type CSSProperties } from 'react';
import {
  ArrowUpRight,
  Check,
  ChevronRight,
  ChevronsRight,
  CircleHelp,
  LoaderCircle,
  CircleDot as Baseball,
} from 'lucide-react';
import { SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar';
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
  AlertDialogAction,
} from '@/components/ui/alert-dialog';
import { Toaster } from '@/components/ui/sonner';
import { toast } from 'sonner';
import { WorldProvider, useWorld } from './world-context';
import { type Player, type Result } from '@dugout/shared/game-view';
import { DynamicsPanel } from '../clubs/club-panels';
import { InboxPanel } from '../inbox/inbox-panel';
import { PlayerContractDialog } from '../contracts/player-contract-room';
import { SchedulePanel } from '../schedule/schedule-panel';
import { CoachProfile } from '../squad/coach-profile';
import { ManagerPersonProfile } from './manager-person-profile';
import { CountryProfile } from '../clubs/country-profile';
import { dateLabel, daysBetween, gameDate } from '@dugout/shared/calendar';
import { StadiumReplay } from '../matches/stadium-replay';
import { LiveMatchScreen } from '../matches/live-match-screen';
import { TacticalBoard, TeamLeadership } from '../squad/management-panels';
import { CoachPanel } from '../squad/coach-panel';
import { WorkspaceNavigation } from './workspace-navigation';
import { RegistrationBoard } from '../squad/registration-board';
import { TrainingCenterPanel } from '../squad/training-center-panel';
import { Badge } from '../../components/game-ui';
import { AppVersion } from '@/components/app-version';
import { nav } from './game-navigation';
import { MobileNavigation } from './mobile-navigation';
import { PlayerSearch } from '../players/player-search';
import type { Act, CareerData } from './game-contracts';
import { NewCareer } from './career-setup';
import { Dashboard } from './dashboard';
import { Squad } from '../squad/squad-panel';
import { World } from '../clubs/world-panel';
import { Market } from '../market/market-panel';
import { ScoutingPanel } from '../scouting/scouting-panel';
import { Agents } from '../market/agents-panel';
import { Finance } from '../finance/finance-panel';
import { Help } from './help-dialog';
import { AppSidebar } from './game-sidebar';
import { CalendarProgress } from './calendar-progress';
import { useCalendarProgress } from './use-calendar-progress';
import { clubSeasonStatus } from '@dugout/shared/season-status';
import { managerStep, matchReportId } from './manager-flow';
import { MatchdayBriefing } from '../matches/matchday-briefing';
import { ActionProgress } from './action-progress';
import { useInboxReadQueue } from '../inbox/use-inbox-read-queue';
import { isSpaceShortcut } from './space-shortcut';
import { conversationKey } from '@dugout/shared/match-media';
import { usePreseasonDelegation } from './use-preseason-delegation';
import { preseasonSkipBlockers } from '@dugout/shared/preseason';
import { MatchConversationPanel } from '../matches/match-conversation-panel';

export function GameScreen({
  initial,
  refreshCatalog,
  initialPlayerId,
  initialView,
  initialReportId,
  initialOfferId,
  initialClubId,
  initialCountry,
  initialCoachId,
  initialManagerId,
  initialTradeTarget,
  initialScoutTab,
  initialScoutMission,
}: {
  initial: CareerData;
  refreshCatalog: () => Promise<void>;
  initialPlayerId?: string;
  initialView?: string;
  initialReportId?: string;
  initialOfferId?: string;
  initialClubId?: string;
  initialCountry?: string;
  initialCoachId?: string;
  initialManagerId?: string;
  initialTradeTarget?: string;
  initialScoutTab?: string;
  initialScoutMission?: string;
}) {
  const { clubs, leagues, getClub, getLeague, nextFixture, catalogVersion, marketPlayers } =
    useWorld();
  const router = useRouter();
  const requestedView = initialCoachId
    ? 'coach-profile'
    : initialManagerId
      ? 'manager-person'
      : initialCountry
        ? 'country'
        : initialClubId
          ? 'club'
          : initialOfferId
            ? 'job-offers'
            : initialPlayerId
              ? 'player'
              : nav.some((n) => n.id === initialView)
                ? initialView!
                : initialReportId
                  ? 'inbox'
                  : 'home';
  const setView = (id: string) =>
    router.push(id === 'match' ? '/match' : '/?view=' + encodeURIComponent(id));
  const setPlayer = (p: Player) =>
    router.push('/players/' + encodeURIComponent(p.id) + '?from=' + encodeURIComponent(view));
  const {
    g,
    ledger,
    loading,
    error,
    busy,
    saveFailed,
    pendingAction,
    requestPhase,
    load,
    act: commitAction,
  } = useCareerSession(initial);
  const [setup, setSetup] = useState(false),
    [newConfirm, setNewConfirm] = useState(false),
    [replay, setReplay] = useState<Result | null>(null),
    [help, setHelp] = useState(false);
  const awayFromClub = !!g && (isUnemployed(g) || !!g.managerCareer?.vacationUntil);
  const view =
    awayFromClub &&
    ![
      'home',
      'inbox',
      'world',
      'country',
      'coach-profile',
      'manager-person',
      'club',
      'player',
      'manager',
      'manager-contract',
      'manager-history',
      'jobs',
      'job-security',
      'job-offers',
      'staff',
      'records',
      'registrations',
    ].includes(requestedView)
      ? g && isUnemployed(g)
        ? 'jobs'
        : 'manager-contract'
      : requestedView === 'staff' && g && isUnemployed(g)
        ? 'jobs'
        : requestedView;
  const [contractPlayer, setContractPlayer] = useState<Player | null>(null);
  const [reportEpoch, setReportEpoch] = useState(0);
  const act: Act = async (action) => {
    const state = await commitAction(action);
    if (!state) return null;
    if (action.type === 'signManager') await refreshCatalog();
    if (['signManager', 'resignManager', 'startVacation'].includes(String(action.type)))
      setView('manager');
    if (action.type === 'startMatch') router.push('/match');
    return state;
  };
  const inboxReads = useInboxReadQueue(g);
  const calendarProgress = useCalendarProgress(g, act);
  const seriesControl = useSeriesDelegation(g, act, busy);
  const progressing = calendarProgress.journey?.running === true || seriesControl.running;
  function openReport(id?: string) {
    setReportEpoch((n) => n + 1);
    router.push('/?view=inbox' + (id ? '&report=' + encodeURIComponent(id) : ''));
  }
  const { skipOpen, setSkipOpen, skipFuture, setSkipFuture, delegatePreseason } =
    usePreseasonDelegation({
      game: g,
      busy,
      progressing,
      act,
      closeProgress: calendarProgress.close,
      openReport,
      openMatchday: () => setView('matchday'),
    });
  async function openReplay(result: Result) {
    if (result.log.length) {
      setReplay(result);
      return;
    }
    try {
      const res = await careerFetch('/api/career/matches/' + encodeURIComponent(result.id), {
        cache: 'no-store',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setReplay(data);
    } catch {
      toast.error('경기 기록을 불러오지 못했습니다. 다시 시도해 주세요.');
    }
  }
  async function simulate(count = 1) {
    if (!g || g.liveMatch || busy || progressing) return;
    if (document.querySelector('[data-unsaved-plan="true"]')) {
      toast.error('변경한 타순·전술을 적용하거나 되돌린 뒤 진행해 주세요.');
      return;
    }
    const next = await calendarProgress.run(g, count === 1 ? 45 : count, count > 1);
    if (next?.progress?.newsIds.length) openReport();
    else if (next?.progress?.stop === 'fixture') setView('matchday');
  }
  const pair = g ? nextFixture(g) : null;
  const interviewReady = !!(
    g &&
    pair &&
    (g.media?.preparedFor === conversationKey(g, pair) ||
      (g.engagement?.interviews !== 'manual' && g.staff.length > 0))
  );
  const baseStep = g ? managerStep(g, !!pair, view) : null;
  const step =
    baseStep?.kind === 'matchday' && (view === 'matchday' || view === 'media') && !interviewReady
      ? {
          ...baseStep,
          label: '경기 전 인터뷰',
          detail: '기자 질문과 라커룸 대화를 마치고 경기장으로 이동하세요.',
        }
      : baseStep?.kind === 'matchday' && view === 'media' && interviewReady
        ? { ...baseStep, label: '선수단 제출 · 경기장으로' }
        : baseStep;
  async function continueFlow() {
    if (!g || !step || busy || progressing) return;
    if (g.managerCareer?.vacationUntil && !isUnemployed(g)) {
      const days = Math.max(1, daysBetween(gameDate(g), g.managerCareer.vacationUntil));
      const next = await calendarProgress.run(g, days, true);
      if (next && !next.managerCareer?.vacationUntil) {
        calendarProgress.close();
        openReport(next.news.find((n) => n.vacationSummary?.through === gameDate(next))?.id);
      }
      return;
    }
    if (awayFromClub) {
      if (step.reportId) {
        openReport(step.reportId);
        return;
      }
      const next = await act({ type: 'managerContinue', count: 7 });
      if (next) {
        openReport();
      }
      return;
    }
    if (g.liveMatch) {
      setView('match');
      return;
    }
    const unsaved = document.querySelector('[data-unsaved-plan="true"]');
    if (unsaved) {
      unsaved.scrollIntoView({ block: 'center' });
      toast.error('변경한 타순·전술을 적용하거나 되돌린 뒤 진행해 주세요.');
      return;
    }
    calendarProgress.close();
    if (step.reportId) openReport(step.reportId);
    else if (step.kind === 'media') {
      if (view === 'media') toast.info('질문과 팀 대화에 답하거나 코치에게 맡겨 주세요.');
      else setView('media');
    } else if (step.kind === 'matchday') {
      if (view === 'matchday' || view === 'media') {
        if (interviewReady) await act({ type: 'startMatch' });
        else if (view === 'media') toast.info('질문과 팀 대화에 답하거나 코치에게 맡겨 주세요.');
        else setView('media');
      } else setView('matchday');
    } else if (step.kind === 'contractReply') {
      const next = await act({ type: 'managerContinue', count: 1 });
      if (next) openReport(next.news.find((n) => n.managerOfferId === step.offerId && !n.read)?.id);
    } else if (step.kind === 'contract') {
      router.push(`/interviews/${encodeURIComponent(step.offerId!)}`);
    } else if (step.kind === 'season') {
      const next = await act({ type: 'nextSeason' });
      if (next) openReport();
    } else await simulate();
  }
  const matchAct: Act = async (action) => {
    const next = await act(action);
    if (next && g && action.type === 'completeMatch') {
      calendarProgress.close();
      openReport(matchReportId(g, next));
    }
    return next;
  };
  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if (!isSpaceShortcut(event)) return;
      if (
        document.querySelector('[role="dialog"], [role="alertdialog"]') ||
        setup ||
        !g ||
        progressing ||
        busy
      )
        return;
      event.preventDefault();
      void continueFlow();
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  });
  if ((!g || setup) && currentCareerSlot() === 'challenge')
    return (
      <>
        <ActionProgress action={pendingAction} phase={requestPhase} />
        <ChallengeCareer
          g={g}
          act={act}
          busy={busy}
          autoOpen={setup}
          onClose={() => setSetup(false)}
          onStarted={async () => {
            await refreshCatalog();
            setSetup(false);
            setView('home');
          }}
        />
        <Toaster theme="light" position="bottom-right" />
      </>
    );
  if (!g || setup)
    return (
      <>
        <ActionProgress action={pendingAction} phase={requestPhase} />
        <NewCareer
          loading={loading}
          error={error}
          retry={load}
          busy={busy}
          existing={!!g}
          cancel={() => setSetup(false)}
          onStart={async (options) => {
            const { club, unemployed, preseason } = options;
            const result = await act({ type: 'start', ...options, replace: !!g });
            if (result) {
              await refreshCatalog();
              setSetup(false);
              if (unemployed) openReport(result.news.find((n) => n.kind === 'manager')?.id);
              else setView('home');
              toast.success(
                unemployed
                  ? '무직 감독으로 시작했습니다. 첫 구단에 지원해 보세요.'
                  : `${getClub(club).name}의 감독으로 ${preseason ? '취임했습니다.' : '개막일에 취임했습니다.'}`,
              );
            }
          }}
        />
        <Link className="setup-save-link text-button" href="/saves">
          저장 관리 · 복구
        </Link>
        <Toaster theme="light" position="bottom-right" />
      </>
    );
  const club = getClub(g.club),
    league = getLeague(club.league);
  const pending = busy;
  const selectedPlayer = initialPlayerId
    ? g.roster.find((p) => p.id === initialPlayerId) ||
      marketPlayers(g).find((p) => p.id === initialPlayerId)
    : undefined;
  return (
    <SidebarProvider style={{ '--sidebar-width': '224px' } as CSSProperties}>
      <ActionProgress action={pendingAction} phase={requestPhase} />
      {!['player', 'match', 'matchday'].includes(view) && (
        <div style={{ display: 'contents' }} inert={progressing || undefined}>
          <AppSidebar g={g} view={view} onView={setView} onNew={() => setNewConfirm(true)} />
        </div>
      )}
      <main
        data-view={view}
        className={`workspace ${view === 'match' ? 'match-workspace' : view === 'matchday' ? 'matchday-workspace' : view === 'player' ? 'player-workspace' : ''}`}
      >
        {!['match', 'matchday'].includes(view) && (
          <header className="topbar" inert={progressing || undefined}>
            <div className="breadcrumb">
              {view === 'player' ? (
                <Link
                  className="button secondary compact"
                  href={`/?view=${initialView && nav.some((n) => n.id === initialView) ? initialView : 'squad'}`}
                >
                  ← 목록으로
                </Link>
              ) : (
                <SidebarTrigger className="mobile-menu" aria-label="메뉴 열기" />
              )}
              {!isUnemployed(g) && <Badge club={club} size="small" />}
              <div>
                <strong>
                  {isUnemployed(g) ? (
                    `${g.manager} · 무직`
                  ) : (
                    <Link href={`/clubs/${encodeURIComponent(g.club)}`}>{club.name}</Link>
                  )}
                </strong>
                <span>
                  {isUnemployed(g) ? '감독 사무실' : league.name}
                  <ChevronRight size={11} />
                  {view === 'player'
                    ? '선수 상세'
                    : initialOfferId
                      ? managerOfferActionLabel(
                          g.managerCareer?.offers.find((o) => o.id === initialOfferId),
                          g,
                        )
                      : view === 'club'
                        ? '구단 정보'
                        : nav.find((n) => n.id === view)?.label}
                </span>
              </div>
            </div>
            <PlayerSearch g={g} onPlayer={setPlayer} />
            <div className="topbar-right">
              <details className="manager-quick-menu">
                <summary>{g.manager} 감독</summary>
                <div onClick={(e) => e.currentTarget.closest('details')?.removeAttribute('open')}>
                  <Link href="/?view=manager">내 프로필</Link>
                  <Link href="/?view=manager-contract">계약 · 휴가 · 사퇴</Link>
                  <Link href="/?view=manager-history">감독 경력</Link>
                  <Link href="/manager/offers">받은 면접 · 계약 제안</Link>
                  <Link href="/?view=jobs">채용 센터</Link>
                </div>
              </details>
              <span className={`save-state ${saveFailed ? 'save-error' : ''}`} aria-live="polite">
                {pending ? <LoaderCircle className="spin" size={12} /> : <Check size={12} />}{' '}
                {pending
                  ? '저장 중'
                  : saveFailed
                    ? '저장 확인 필요'
                    : inboxReads.viewed.size
                      ? '읽음은 다음 진행 시 저장'
                      : '자동 저장됨'}
              </span>
              <button className="icon-button" aria-label="게임 안내" onClick={() => setHelp(true)}>
                <CircleHelp size={18} />
              </button>
              <div className="date">
                <b>{g.year} 시즌</b>
                <span>
                  {g.phase === 'preseason'
                    ? dateLabel(g)
                    : g.phase === 'regular'
                      ? `${dateLabel(g)} · 정규 시즌`
                      : clubSeasonStatus(g).label}
                </span>
              </div>
              <div className="page-actions">
                {g.phase !== 'finished' ? (
                  <>
                    <details className="advance-menu" hidden={awayFromClub}>
                      <summary aria-label="자동 진행 옵션">
                        <ChevronsRight size={18} />
                      </summary>
                      <div>
                        <strong>자동 진행</strong>
                        <p>하루씩 저장하며 다음 경기나 새 보고, 답변할 이슈가 생기면 멈춥니다.</p>
                        <button
                          className="button secondary"
                          disabled={busy}
                          onClick={(event) => {
                            event.currentTarget.closest('details')?.removeAttribute('open');
                            void simulate();
                          }}
                        >
                          다음 일정까지 자동 진행
                        </button>
                        {g.phase === 'preseason' && (
                          <div className="advance-menu-skip">
                            <strong>프리시즌 건너뛰기</strong>
                            <p>남은 {-g.day}일을 코치진에게 맡기고 정규시즌 개막일에서 멈춥니다.</p>
                            <button
                              className="button secondary"
                              disabled={busy}
                              onClick={(event) => {
                                event.currentTarget.closest('details')?.removeAttribute('open');
                                setSkipOpen(true);
                              }}
                            >
                              개막으로 넘어가기
                            </button>
                          </div>
                        )}
                      </div>
                    </details>
                    <button
                      className="button primary continue-button"
                      aria-keyshortcuts="Space"
                      disabled={busy || (!!g.liveMatch && view === 'match')}
                      onClick={continueFlow}
                      title={step?.detail}
                    >
                      {busy ? (
                        <LoaderCircle size={16} className="spin" />
                      ) : (
                        <>
                          <span>{g.liveMatch ? '경기장으로' : step?.label}</span>
                          <ChevronRight size={18} />
                        </>
                      )}
                    </button>
                  </>
                ) : (
                  <button
                    className="button primary continue-button"
                    aria-keyshortcuts="Space"
                    disabled={busy}
                    onClick={continueFlow}
                  >
                    {step?.label}
                    <ChevronRight size={18} />
                  </button>
                )}
              </div>
            </div>
          </header>
        )}
        {currentCareerSlot() === 'challenge' && view !== 'home' && (
          <div className="challenge-slot-banner">
            <strong>도전 커리어</strong>
            <button
              className="text-button"
              disabled={busy || progressing}
              onClick={() => switchCareerSlot('main')}
            >
              본 커리어로 돌아가기
            </button>
          </div>
        )}
        <WorkspaceNavigation view={view} unemployed={isUnemployed(g)} onView={setView} />
        {calendarProgress.journey && !seriesControl.running && (
          <CalendarProgress
            journey={calendarProgress.journey}
            g={g}
            pause={calendarProgress.pause}
            close={calendarProgress.close}
            onReports={() => openReport()}
            onMatchday={() => setView('matchday')}
          />
        )}
        {seriesControl.running && (
          <div className="series-running" role="status">
            <strong>연전 위임 · {g.engagement?.seriesRun?.played || 0}경기 완료</strong>
            <span>한 경기씩 자동 저장 중</span>
            <button className="button secondary" onClick={seriesControl.pause}>
              이번 저장 후 멈춤
            </button>
          </div>
        )}
        <div className="workspace-body" inert={progressing || undefined}>
          {saveFailed && (
            <div className="decision-banner" role="alert">
              <span>마지막 요청을 완료하지 못했습니다. 저장된 상태를 다시 확인해 주세요.</span>
              <button className="text-button" onClick={() => window.location.reload()}>
                저장 상태 다시 불러오기
              </button>
            </div>
          )}
          {g.news.some((n) => n.choiceKind && !n.choice) && (
            <div className="decision-banner">
              <span>감독의 답변을 기다리는 선수 면담이 있습니다.</span>
              <button className="text-button" onClick={() => setView('inbox')}>
                수신함에서 확인 →
              </button>
            </div>
          )}
          {view !== 'match' && !isUnemployed(g) && g.catalogVersion !== catalogVersion && (
            <div className="preseason-banner">
              <strong>선수·코치 DB 업데이트</strong>
              <span>현재 계약과 시즌 기록을 유지하며 누락 선수를 추가합니다.</span>
              <button disabled={busy} onClick={() => act({ type: 'syncCatalog' })}>
                새 명단 반영 →
              </button>
            </div>
          )}
          {g.phase === 'preseason' &&
            !awayFromClub &&
            !g.liveMatch &&
            ['home', 'matchday', 'tactics', 'schedule'].includes(view) && (
              <div className="preseason-banner" data-testid="preseason-banner">
                <strong>정규시즌 개막까지 {-g.day}일</strong>
                <span>
                  전술 숙련도 {Math.round(g.tacticFamiliarity ?? 55)}% · 연습경기{' '}
                  {g.history.filter((r) => r.friendly).length}/4회
                </span>
                <div className="preseason-banner-actions">
                  {view !== 'tactics' && (
                    <button onClick={() => setView('tactics')}>전술 준비 →</button>
                  )}
                  <button
                    className="preseason-skip-link"
                    disabled={busy || progressing}
                    onClick={() => setSkipOpen(true)}
                  >
                    남은 프리시즌 코치에게 맡기고 개막으로 →
                  </button>
                </div>
              </div>
            )}
          {g.liveMatch && view !== 'match' && (
            <div className="preseason-banner">
              <strong>진행 중인 경기가 있습니다</strong>
              <span>저장한 경기 위치에서 이어갈 수 있습니다.</span>
              <button onClick={() => setView('match')}>경기장으로 →</button>
            </div>
          )}
          {view === 'club' && initialClubId && (
            <ClubProfile
              key={initialClubId}
              g={g}
              clubId={initialClubId}
              act={act}
              busy={busy}
              onPlayer={setPlayer}
            />
          )}
          {view === 'player' && (
            <>
              <Link
                className="text-button player-back"
                href={
                  '/?view=' +
                  encodeURIComponent(nav.some((n) => n.id === initialView) ? initialView! : 'squad')
                }
              >
                ← 목록으로
              </Link>
              {selectedPlayer ? (
                <PlayerProfile
                  key={selectedPlayer.id}
                  player={selectedPlayer}
                  game={g}
                  act={act}
                  busy={busy}
                />
              ) : (
                <RetiredPlayerProfile g={g} id={initialPlayerId || ''} />
              )}
            </>
          )}

          {view === 'matchday' && !awayFromClub && (
            <SeriesDelegationPanel g={g} busy={busy} control={seriesControl} />
          )}
          {view === 'home' && isUnemployed(g) && (
            <UnemployedHome
              g={g}
              busy={busy}
              onContinue={continueFlow}
              continueLabel={step!.label}
            />
          )}
          {view === 'home' && !isUnemployed(g) && (
            <Dashboard
              challenge={currentCareerSlot() === 'challenge'}
              seriesPanel={
                !awayFromClub && <SeriesDelegationPanel g={g} busy={busy} control={seriesControl} />
              }
              act={act}
              g={g}
              setView={setView}
              simulate={continueFlow}
              continueLabel={step!.label}
              busy={busy}
              onPlayer={setPlayer}
              replay={openReplay}
              onReport={openReport}
            />
          )}
          {view === 'home' && (
            <div className="career-mode-control" id="career-mode-control">
              <ChallengeCareer
                g={g}
                act={act}
                busy={busy}
                onStarted={async () => {
                  await refreshCatalog();
                  setView('home');
                }}
              />
            </div>
          )}
          {view === 'inbox' && (
            <InboxPanel
              key={`${initialReportId || ''}:${reportEpoch}`}
              reads={inboxReads}
              initialReportId={initialReportId}
              onReplay={openReplay}
              onNegotiate={setContractPlayer}
              g={g}
              act={act}
              busy={busy || contractPlayer !== null}
              onPlayer={setPlayer}
            />
          )}
          {view === 'matchday' && (
            <MatchdayBriefing
              act={act}
              g={g}
              onView={setView}
              onPlayer={setPlayer}
              onContinue={continueFlow}
              label={step!.label}
              busy={busy}
            />
          )}
          {view === 'media' && (
            <MatchConversationPanel g={g} act={act} busy={busy} onContinue={continueFlow} />
          )}
          {nextFixture(g) && ['tactics', 'reserves', 'squad', 'player'].includes(view) && (
            <Link className="button secondary matchday-return" href="/?view=matchday">
              경기 준비로 돌아가기 <ChevronRight size={15} />
            </Link>
          )}

          {['jobs', 'job-security'].includes(view) && (
            <ManagerJobsPanel
              key={view}
              g={g}
              act={act}
              busy={busy}
              security={view === 'job-security'}
            />
          )}
          {view === 'records' && <RecordsPanel g={g} act={act} busy={busy} />}
          {['manager', 'manager-contract', 'manager-history', 'vision', 'job-offers'].includes(
            view,
          ) && (
            <ManagerPanel
              key={`${g.club}:${view}`}
              g={g}
              act={act}
              busy={busy || progressing}
              onContinue={() => void continueFlow()}
              mode={
                view === 'manager'
                  ? 'profile'
                  : view === 'manager-contract'
                    ? 'contract'
                    : view === 'manager-history'
                      ? 'history'
                      : view === 'vision'
                        ? 'vision'
                        : 'offers'
              }
              offerId={initialOfferId}
            />
          )}

          {view === 'reserves' && <CoachRecommendations g={g} act={act} busy={busy} />}
          {view === 'dynamics' && <DynamicsPanel g={g} onPlayer={setPlayer} />}
          {view === 'squad' && <Squad g={g} onPlayer={setPlayer} act={act} busy={busy} />}
          {view === 'reserves' && <ReservePanel g={g} act={act} busy={busy} onPlayer={setPlayer} />}
          {view === 'registrations' && <RegistrationBoard g={g} onPlayer={setPlayer} />}
          {view === 'training' && <TrainingCenterPanel key={g.club} g={g} act={act} busy={busy} />}
          {view === 'tactics' && (
            <>
              <TeamLeadership g={g} act={act} busy={busy} onPlayer={setPlayer} />
              <TacticalBoard g={g} act={act} busy={busy} onPlayer={setPlayer} />
            </>
          )}
          {view === 'schedule' && <SchedulePanel g={g} replay={openReplay} />}
          {view === 'coach-profile' && initialCoachId && <CoachProfile g={g} id={initialCoachId} />}
          {view === 'manager-person' && initialManagerId && (
            <ManagerPersonProfile g={g} id={initialManagerId} act={act} busy={busy} />
          )}
          {view === 'country' && initialCountry && (
            <CountryProfile key={initialCountry} g={g} country={initialCountry} />
          )}
          {view === 'world' && <World g={g} onPlayer={setPlayer} />}

          {view === 'medical' && <MedicalPanel g={g} act={act} busy={busy} />}
          {view === 'trade' && (
            <TradePanel
              key={initialTradeTarget || 'trade'}
              g={g}
              act={act}
              busy={busy}
              targetId={initialTradeTarget}
            />
          )}
          {view === 'draft' && <DraftPanel g={g} act={act} busy={busy} />}
          {view === 'market' && <Market g={g} onPlayer={setPlayer} />}
          {view === 'scouting' && (
            <ScoutingPanel
              key={`${initialScoutTab || 'scouting'}:${initialScoutMission || ''}`}
              initialTab={initialScoutTab}
              initialMissionId={initialScoutMission}
              g={g}
              act={act}
              busy={busy}
              onPlayer={setPlayer}
              onNegotiate={setContractPlayer}
            />
          )}
          {view === 'agents' && (
            <Agents
              g={g}
              act={act}
              busy={busy}
              onPlayer={setPlayer}
              onNegotiate={setContractPlayer}
            />
          )}
          {view === 'staff' && <CoachPanel g={g} act={act} busy={busy} />}
          {view === 'finance' && <Finance g={g} ledger={ledger} />}
          {view === 'match' &&
            (g.liveMatch ? (
              <LiveMatchScreen g={g} act={matchAct} busy={busy} />
            ) : (
              <section className="panel panel-content">
                <h1>경기장</h1>
                <p>진행 중인 경기가 없습니다. 경기 준비에서 다음 일정을 확인하세요.</p>
                <button className="button primary" onClick={() => setView('matchday')}>
                  경기 준비로
                </button>
              </section>
            ))}
        </div>
        <footer className="game-footer" inert={progressing || undefined}>
          <span className="game-footer-info">
            <AppVersion />
            <span>
              2026 · {leagues.length} 리그 · {clubs.length} 구단
            </span>
          </span>
          <button onClick={() => setHelp(true)}>
            게임 규칙 · 데이터 안내 <ArrowUpRight size={13} />
          </button>
        </footer>
      </main>
      {!['match', 'matchday', 'player'].includes(view) && (
        <MobileNavigation
          view={view}
          unemployed={g.managerCareer?.status === 'unemployed'}
          unread={g.news.filter((item) => !item.read).length}
          disabled={busy || progressing}
          onContinue={continueFlow}
          continueLabel={g.liveMatch ? '경기장으로' : step?.label || '계속 진행'}
          date={dateLabel(g)}
          onView={setView}
        />
      )}
      <StadiumReplay result={replay} close={() => setReplay(null)} />
      {contractPlayer && (
        <PlayerContractDialog
          player={g.roster.find((p) => p.id === contractPlayer.id) || contractPlayer}
          g={g}
          act={act}
          busy={busy}
          close={() => setContractPlayer(null)}
        />
      )}
      <Help open={help} close={() => setHelp(false)} />
      <AlertDialog open={skipOpen} onOpenChange={setSkipOpen}>
        <AlertDialogContent className="confirm-dialog preseason-skip-dialog">
          {(() => {
            const blockers = preseasonSkipBlockers(g);
            const friendliesLeft = Math.max(0, 4 - g.history.filter((r) => r.friendly).length);
            const blockerLabel = {
              managerOffer: '감독 면접·계약 제안',
              deal: '선수 계약 답변',
              coachDeal: '코치 계약 답변',
              saleOffer: '현금 트레이드 제안',
              draft: '진행 중인 신인 선발',
              trade: '트레이드 답변',
            } as const;
            return (
              <>
                <AlertDialogHeader>
                  <AlertDialogTitle>남은 프리시즌을 코치진에게 맡길까요?</AlertDialogTitle>
                  <AlertDialogDescription>
                    {dateLabel(g)}부터 개막일까지 {-g.day}일을 하루씩 진행하고 정규시즌 개막일에
                    멈춥니다. 커리어와 기록은 초기화되지 않습니다.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <div className="preseason-skip-summary">
                  <span>
                    <b>연습경기 {friendliesLeft}회</b> · 코치가 자동으로 지휘하며 정규 기록에는
                    포함되지 않습니다.
                  </span>
                  <span>
                    <b>급여 · 부상 회복 · 다른 리그 경기</b> · 날짜별로 그대로 정산되고 기록됩니다.
                  </span>
                </div>
                <ul className="preseason-skip-list">
                  <li>선수 면담은 코치가 대신 답합니다. 경기 전후 인터뷰는 생략됩니다.</li>
                  <li>
                    감독 채용 연락이나 계약 답변이 새로 도착하면 그 날짜에서 멈추고 수신함으로
                    안내합니다. 어떤 제안도 감독 확인 없이 만료·수락되지 않습니다.
                  </li>
                </ul>
                {blockers.length > 0 && (
                  <div className="preseason-skip-blockers" role="alert">
                    <strong>먼저 답변이 필요한 제안 {blockers.length}건</strong>
                    <ul>
                      {blockers.map((b) => (
                        <li key={`${b.kind}:${b.id}`}>
                          {blockerLabel[b.kind]} ·{' '}
                          {b.kind === 'managerOffer' || b.kind === 'draft' || b.kind === 'trade'
                            ? clubs.find((c) => c.id === b.subject)?.name ||
                              leagues.find((l) => l.id === b.subject)?.name ||
                              b.subject
                            : b.subject}
                        </li>
                      ))}
                    </ul>
                    <button
                      className="text-button"
                      onClick={() => {
                        setSkipOpen(false);
                        setView(
                          blockers[0].kind === 'managerOffer'
                            ? 'job-offers'
                            : blockers[0].kind === 'coachDeal'
                              ? 'staff'
                              : blockers[0].kind === 'trade'
                                ? 'trade'
                                : blockers[0].kind === 'draft'
                                  ? 'draft'
                                  : 'agents',
                        );
                      }}
                    >
                      제안 확인하러 가기 →
                    </button>
                  </div>
                )}
                <label className="preseason-skip-check">
                  <input
                    type="checkbox"
                    checked={skipFuture}
                    onChange={(e) => setSkipFuture(e.target.checked)}
                  />
                  <span>
                    다음 시즌부터 프리시즌 없이 개막일에 시작
                    <small>
                      현재 설정: {g.rules?.preseason === false ? '개막일 시작' : '프리시즌 4주'} ·
                      체크하면 이후 시즌은 개막일부터 시작합니다.
                    </small>
                  </span>
                </label>
                <AlertDialogFooter>
                  <AlertDialogCancel>돌아가기</AlertDialogCancel>
                  <AlertDialogAction
                    disabled={busy || blockers.length > 0}
                    onClick={() => void delegatePreseason()}
                  >
                    코치에게 맡기고 개막으로
                  </AlertDialogAction>
                </AlertDialogFooter>
              </>
            );
          })()}
        </AlertDialogContent>
      </AlertDialog>
      <AlertDialog open={newConfirm} onOpenChange={setNewConfirm}>
        <AlertDialogContent className="confirm-dialog">
          <AlertDialogHeader>
            <AlertDialogTitle>새 구단에서 시작할까요?</AlertDialogTitle>
            <AlertDialogDescription>
              새 커리어를 최종 시작하면 현재 커리어의 선수·계약·시즌 기록이 교체됩니다.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>돌아가기</AlertDialogCancel>
            <AlertDialogAction onClick={() => setSetup(true)}>구단 선택으로</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <Toaster theme="light" position="bottom-right" />
    </SidebarProvider>
  );
}

export default function Game({
  initialPlayerId,
  initialView,
  initialReportId,
  initialOfferId,
  initialClubId,
  initialCountry,
  initialCoachId,
  initialManagerId,
  initialTradeTarget,
  initialScoutTab,
  initialScoutMission,
}: {
  initialPlayerId?: string;
  initialView?: string;
  initialReportId?: string;
  initialOfferId?: string;
  initialClubId?: string;
  initialCountry?: string;
  initialCoachId?: string;
  initialManagerId?: string;
  initialTradeTarget?: string;
  initialScoutTab?: string;
  initialScoutMission?: string;
} = {}) {
  const { data, error, reconnect, refreshCatalog } = useGameResources();
  if (!data)
    return (
      <main className="catalog-loading">
        <div className="brand">
          <Baseball />
          <span>
            DUGOUT<i>WORLD BASEBALL MANAGER</i>
          </span>
        </div>
        {error ? (
          <>
            <h1>커리어를 불러오지 못했습니다</h1>
            <p>{error}</p>
            <button className="button primary" onClick={reconnect}>
              다시 연결
            </button>
          </>
        ) : (
          <>
            <LoaderCircle size={32} className="spin" />
            <h1>커리어 불러오는 중</h1>
            <p>리그, 선수단, 저장된 커리어를 불러오는 중입니다.</p>
          </>
        )}
      </main>
    );
  return (
    <WorldProvider world={data.world}>
      <GameScreen
        initial={data.career}
        initialPlayerId={initialPlayerId}
        initialView={initialView}
        initialReportId={initialReportId}
        initialOfferId={initialOfferId}
        initialClubId={initialClubId}
        initialCountry={initialCountry}
        initialCoachId={initialCoachId}
        initialManagerId={initialManagerId}
        initialTradeTarget={initialTradeTarget}
        initialScoutTab={initialScoutTab}
        initialScoutMission={initialScoutMission}
        refreshCatalog={refreshCatalog}
      />
    </WorldProvider>
  );
}
