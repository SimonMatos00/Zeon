import FitImage from './FitImage.jsx';

// Arte do trabalho: a imagem real ou, enquanto não houver, uma arte provisória.
// Nas capas (grade, carrossel) a imagem preenche o quadro e pode ser cortada;
// com `full` (trabalho aberto) ela aparece inteira, sem corte.
function DesignArt({ project, full = false }) {
  if (project.image) {
    return full ? (
      <FitImage className="design-art" src={project.image} alt={project.title} />
    ) : (
      <img className="design-art" src={project.image} alt={project.title} draggable="false" />
    );
  }
  const [c1, c2] = project.palette;
  return (
    <div className="design-art design-art--placeholder" style={{ '--c1': c1, '--c2': c2 }} aria-hidden="true">
      <span>{project.title.charAt(0)}</span>
    </div>
  );
}

export default DesignArt;
