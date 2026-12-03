package com.zeon.team;

import com.zeon.common.ApiException;
import com.zeon.common.Reordering;
import com.zeon.common.Text;
import com.zeon.team.TeamDtos.MemberRequest;
import com.zeon.team.TeamDtos.MemberResponse;
import java.util.Comparator;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class TeamService {

    private final TeamMemberRepository repository;

    public TeamService(TeamMemberRepository repository) {
        this.repository = repository;
    }

    @Transactional(readOnly = true)
    public List<MemberResponse> listPublic() {
        return repository.findAllByPublishedTrueOrderBySortOrderAsc().stream()
                .map(m -> MemberResponse.of(m, false))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<MemberResponse> listAll() {
        return repository.findAllByOrderBySortOrderAsc().stream()
                .map(m -> MemberResponse.of(m, true))
                .toList();
    }

    @Transactional
    public MemberResponse create(MemberRequest request) {
        int next = repository.findTopByOrderBySortOrderDesc()
                .map(m -> m.getSortOrder() + 1)
                .orElse(1);
        TeamMember member = new TeamMember(
                request.name().trim(),
                request.role().trim(),
                request.photoUrl().trim(),
                Text.blankToNull(request.description()),
                Text.blankToNull(request.backgroundUrl()),
                Text.blankToNull(request.leftText()),
                Text.blankToNull(request.rightText()),
                Boolean.TRUE.equals(request.published()),
                next);
        return MemberResponse.of(repository.save(member), true);
    }

    @Transactional
    public MemberResponse update(Long id, MemberRequest request) {
        TeamMember member = find(id);
        member.update(
                request.name().trim(),
                request.role().trim(),
                request.photoUrl().trim(),
                Text.blankToNull(request.description()),
                Text.blankToNull(request.backgroundUrl()),
                Text.blankToNull(request.leftText()),
                Text.blankToNull(request.rightText()),
                Boolean.TRUE.equals(request.published()));
        return MemberResponse.of(member, true);
    }

    @Transactional
    public void delete(Long id) {
        repository.delete(find(id));
    }

    @Transactional
    public List<MemberResponse> reorder(List<Long> ids) {
        List<TeamMember> all = repository.findAllByOrderBySortOrderAsc();
        Reordering.apply(all, ids, TeamMember::getId, TeamMember::setSortOrder);
        return all.stream()
                .sorted(Comparator.comparingInt(TeamMember::getSortOrder))
                .map(m -> MemberResponse.of(m, true))
                .toList();
    }

    private TeamMember find(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Integrante não encontrado."));
    }
}
